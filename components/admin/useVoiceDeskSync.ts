"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ClinicStoreState } from "@/lib/clinicStore";
import {
  buildVoiceDeskSyncPayload,
  getSyncPayloadFingerprint,
} from "@/lib/voicedeskSync";

const LAST_SYNC_STORAGE_KEY = "aarogya-voicedesk-last-sync";
const AUTO_SYNC_DEBOUNCE_MS = 1_500;
const syncTimestampListeners = new Set<() => void>();

function readLastSyncedAt(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(LAST_SYNC_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeLastSyncedAt(iso: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_SYNC_STORAGE_KEY, iso);
  } catch {
    // Ignore storage access errors in restricted browsing modes.
  }
  for (const listener of syncTimestampListeners) {
    listener();
  }
}

function subscribeLastSyncedAt(listener: () => void): () => void {
  syncTimestampListeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === LAST_SYNC_STORAGE_KEY) listener();
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    syncTimestampListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getServerLastSyncedAt(): string | null {
  return null;
}

/** Transient toast banner state emitted by live VoiceDesk AI sync. */
export interface VoiceDeskSyncToast {
  /** Semantic tone driving warning vs confirmation styling. */
  tone: "success" | "warning";
  /** Concise single-sentence message safe for 360px viewports. */
  message: string;
}

/** Arguments passed to `useVoiceDeskSync`. */
export interface UseVoiceDeskSyncOptions {
  /** Full live clinic store snapshot watched for timings, rates, and notices. */
  state: ClinicStoreState;
  /** True when the admin is signed in and permitted to call `/api/voicedesk/sync`. */
  enabled: boolean;
  /** True when server-side admin authentication is configured. */
  adminConfigured: boolean;
  /** Invoked when the server returns `401` so the admin gate can re-authenticate. */
  onSessionExpired: () => void;
}

/** Live VoiceDesk AI sync controller returned by `useVoiceDeskSync`. */
export interface VoiceDeskSyncController {
  /** True while a sync POST request is in flight. */
  isSyncing: boolean;
  /** ISO timestamp of the latest successful sync, persisted in localStorage. */
  lastSyncedAt: string | null;
  /** Active warning or success toast, or null when idle. */
  toast: VoiceDeskSyncToast | null;
  /** Trigger an immediate manual sync (cancelling any pending debounce). */
  syncNow: () => void;
  /** Dismiss the active sync toast. */
  dismissToast: () => void;
}

/**
 * Coordinates debounced non-blocking background auto-sync from `/admin` saves
 * to `POST /api/voicedesk/sync` as well as manual "Sync to AI Now" clicks.
 * Local `/admin` edits always persist immediately even if VoiceDesk is offline.
 */
export function useVoiceDeskSync({
  state,
  enabled,
  adminConfigured,
  onSessionExpired,
}: UseVoiceDeskSyncOptions): VoiceDeskSyncController {
  const lastSyncedAt = useSyncExternalStore(
    subscribeLastSyncedAt,
    readLastSyncedAt,
    getServerLastSyncedAt,
  );
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [toast, setToast] = useState<VoiceDeskSyncToast | null>(null);

  const payload = useMemo(() => buildVoiceDeskSyncPayload(state), [state]);
  const fingerprint = useMemo(
    () => getSyncPayloadFingerprint(payload),
    [payload],
  );

  const payloadRef = useRef(payload);
  const lastObservedFingerprintRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const requestControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    payloadRef.current = payload;
  }, [payload]);

  const showToast = useCallback(
    (next: VoiceDeskSyncToast, durationMs: number) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast(next);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const performSync = useCallback(
    async (manual: boolean) => {
      if (!enabled) {
        if (manual) {
          showToast(
            {
              tone: "warning",
              message: adminConfigured
                ? "Sign in to sync clinic data to VoiceDesk AI."
                : "Configure the server admin password and VoiceDesk integration key to enable AI sync.",
            },
            6_500,
          );
        }
        return;
      }

      if (requestControllerRef.current) {
        requestControllerRef.current.abort();
      }
      const controller = new AbortController();
      requestControllerRef.current = controller;
      setIsSyncing(true);

      try {
        const response = await fetch("/api/voicedesk/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          signal: controller.signal,
          body: JSON.stringify(payloadRef.current),
        });

        const data = (await response.json().catch(() => null)) as {
          ok?: boolean;
          synced_at?: string;
          error?: string;
        } | null;

        if (response.status === 401) {
          onSessionExpired();
          showToast(
            {
              tone: "warning",
              message:
                "Saved locally. Admin session expired — sign in again to sync to AI.",
            },
            6_500,
          );
          return;
        }

        if (!response.ok || !data?.ok) {
          const reason = data?.error || `HTTP ${response.status}`;
          showToast(
            {
              tone: "warning",
              message: `Saved locally. AI sync pending: ${reason}`,
            },
            7_000,
          );
          return;
        }

        writeLastSyncedAt(data.synced_at || new Date().toISOString());
        if (manual) {
          showToast(
            {
              tone: "success",
              message: "Synced live rates, timings, and announcements to AI.",
            },
            4_000,
          );
        }
      } catch (error: unknown) {
        if (error instanceof Error && error.name === "AbortError") return;
        showToast(
          {
            tone: "warning",
            message:
              "Saved locally. VoiceDesk AI is temporarily unreachable — try Sync to AI Now.",
          },
          7_000,
        );
      } finally {
        if (requestControllerRef.current === controller) {
          requestControllerRef.current = null;
          setIsSyncing(false);
        }
      }
    },
    [adminConfigured, enabled, onSessionExpired, showToast],
  );

  useEffect(() => {
    if (!enabled) {
      lastObservedFingerprintRef.current = null;
      return;
    }

    // Record the initial snapshot without firing an unsolicited sync on mount.
    if (lastObservedFingerprintRef.current === null) {
      lastObservedFingerprintRef.current = fingerprint;
      return;
    }

    if (lastObservedFingerprintRef.current === fingerprint) {
      return;
    }
    lastObservedFingerprintRef.current = fingerprint;

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void performSync(false);
    }, AUTO_SYNC_DEBOUNCE_MS);
  }, [enabled, fingerprint, performSync]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      requestControllerRef.current?.abort();
    };
  }, []);

  const syncNow = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    lastObservedFingerprintRef.current = fingerprint;
    void performSync(true);
  }, [fingerprint, performSync]);

  return {
    isSyncing,
    lastSyncedAt,
    toast,
    syncNow,
    dismissToast,
  };
}
