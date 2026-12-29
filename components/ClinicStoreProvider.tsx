"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DEFAULT_CLINIC_STORE,
  QUEUE_PRESETS,
  STORE_LIMITS,
  applyCompliancePatch,
  applyLiveQueuePatch,
  applyProcedurePatch,
  applyProfilePatch,
  applyQueueSchedulePatch,
  applySmileCasePatch,
  cloneDefaultClinicStore,
  createLocalStorageAdapter,
  createStoreId,
  estimateTreatmentFee,
  getNextProcedureCode,
  isSafeStoredSmileImage,
  isValidAppointmentStatus,
  isValidProcedureCategory,
  isValidSlotAvailability,
  type AppointmentRecord,
  type AppointmentStatus,
  type ClinicComplianceSettings,
  type ClinicProcedure,
  type ClinicProfile,
  type ClinicStoreAdapter,
  type ClinicStoreSaveResult,
  type ClinicStoreState,
  type FeedbackRating,
  type LiveQueueState,
  type NewAppointmentInput,
  type NewPrivateFeedbackInput,
  type NewProcedureInput,
  type NewSmileCaseInput,
  type PrivateFeedback,
  type QueuePresetId,
  type QueueScheduleSettings,
  type QuickSendLogEntry,
  type SlotAvailability,
  type SmileCase,
} from "@/lib/clinicStore";
import { sanitizeMessageText, sanitizeStoredText } from "@/lib/security";
import { isValidCareTemplate, isValidIndianPhone10 } from "@/lib/postOpGuides";
import { isTrustedDemoSmileImage } from "@/lib/smileGallery";

/** Public actions and live state exposed by `useClinicStore()`. */
export interface ClinicStoreContextValue {
  /** Full live clinic store snapshot synced across browser tabs. */
  state: ClinicStoreState;
  /** Convenience slice for waiting room queue metrics and status. */
  liveQueue: LiveQueueState;
  /** Convenience slice for editable clinic profile and credentials. */
  profile: ClinicProfile;
  /** Convenience slice for appointment time slot availability. */
  slots: ClinicStoreState["slots"];
  /** Convenience slice for all tri-lingual rate card procedures. */
  procedures: ClinicProcedure[];
  /** Convenience slice for all appointments (newest first). */
  appointments: AppointmentRecord[];
  /** Convenience slice for DCI compliance & privacy visibility settings. */
  compliance: ClinicComplianceSettings;
  /** Convenience slice for IST OPD auto-schedule settings. */
  queueSchedule: QueueScheduleSettings;
  /** Convenience slice for the private 1–3 star Review Shield inbox. */
  privateFeedbacks: PrivateFeedback[];
  /** Convenience slice for the last 10 zero-API WhatsApp quick-sends. */
  quickSendLog: QuickSendLogEntry[];
  /** Visibility toggle controlling whether the Smile Gallery renders on `/`. */
  smileGalleryEnabled: boolean;
  /** Ordered Smile Gallery Before/After cases (max 6). */
  smileCases: SmileCase[];
  /** Non-crashing warning message when browser localStorage hits a quota limit. */
  storageWarning: string | null;
  /** Dismiss the active storage quota warning toast/banner. */
  dismissStorageWarning: () => void;
  /** Unread count badge for the Review Shield inbox. */
  unreadFeedbackCount: number;
  /** Update live queue fields (clamps waiting count and wait minutes safely). */
  updateLiveQueue: (patch: Partial<LiveQueueState>) => void;
  /** Apply a one-tap Free/Normal/Busy queue preset atomically. */
  applyQueuePreset: (presetId: QueuePresetId) => void;
  /** Update DCI compliance & visibility settings. */
  updateCompliance: (patch: Partial<ClinicComplianceSettings>) => void;
  /** Update IST OPD auto-schedule settings (times, closed days, auto toggle). */
  updateQueueSchedule: (patch: Partial<QueueScheduleSettings>) => void;
  /** Update editable clinic profile details. */
  updateProfile: (patch: Partial<ClinicProfile>) => void;
  /** Update availability for one appointment slot window. */
  updateSlotAvailability: (slotId: string, availability: SlotAvailability) => void;
  /** Edit an existing rate card procedure inline. */
  updateProcedure: (
    id: string,
    patch: Partial<Omit<ClinicProcedure, "id">>,
  ) => void;
  /** Toggle visibility of a rate card procedure on `/` and the QR standee. */
  toggleProcedureVisibility: (id: string) => void;
  /** Append a new tri-lingual procedure to the rate card. */
  addProcedure: (input: NewProcedureInput) => ClinicProcedure;
  /** Remove a procedure by id. */
  deleteProcedure: (id: string) => void;
  /** Save a new booking or walk-in appointment at the top of the queue. */
  addAppointment: (input: NewAppointmentInput) => AppointmentRecord;
  /** Update workflow status for a single appointment. */
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  /** Delete an appointment entry by id. */
  deleteAppointment: (id: string) => void;
  /** Submit a sanitized 1–3 star private feedback entry from /review. */
  addPrivateFeedback: (input: NewPrivateFeedbackInput) => PrivateFeedback;
  /** Toggle a private feedback entry between unread and resolved. */
  toggleFeedbackStatus: (id: string) => void;
  /** Remove a private feedback entry by id. */
  deleteFeedback: (id: string) => void;
  /** Record a zero-API WhatsApp quick-send action (keeps the last 10). */
  addQuickSendLogEntry: (entry: Omit<QuickSendLogEntry, "id" | "createdAt">) => void;
  /** Add a new Before/After Smile Gallery case (max 6 enforced). */
  addSmileCase: (input: NewSmileCaseInput) => SmileCase | null;
  /** Update an existing Before/After Smile Gallery case. */
  updateSmileCase: (
    id: string,
    patch: Partial<Omit<SmileCase, "id">>,
  ) => void;
  /** Remove a Before/After Smile Gallery case by id. */
  deleteSmileCase: (id: string) => void;
  /** Toggle or explicitly set visibility of the Smile Gallery on `/`. */
  toggleSmileGallery: (enabled?: boolean) => void;
  /** Restore seeded defaults and sync all open tabs immediately. */
  resetDemoData: () => void;
}

const ClinicStoreContext = createContext<ClinicStoreContextValue | null>(null);

const defaultAdapter = createLocalStorageAdapter();
let memoryState: ClinicStoreState = DEFAULT_CLINIC_STORE;
let hasHydratedFromAdapter = false;
let activeAdapter: ClinicStoreAdapter = defaultAdapter;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function hydrateOnce(): ClinicStoreState {
  if (typeof window === "undefined") {
    return DEFAULT_CLINIC_STORE;
  }
  if (!hasHydratedFromAdapter) {
    hasHydratedFromAdapter = true;
    const loaded = activeAdapter.load();
    if (loaded) {
      memoryState = loaded;
    } else {
      memoryState = cloneDefaultClinicStore();
      activeAdapter.save(memoryState);
    }
  }
  return memoryState;
}

function commitState(next: ClinicStoreState): ClinicStoreSaveResult {
  memoryState = next;
  hasHydratedFromAdapter = true;
  const result = activeAdapter.save(next);
  notifyListeners();
  return result ?? { ok: true };
}

function updateState(
  updater: (prev: ClinicStoreState) => ClinicStoreState,
): ClinicStoreSaveResult {
  const prev = hydrateOnce();
  const updated = updater(prev);
  const stamped: ClinicStoreState = {
    ...updated,
    updatedAt: new Date().toISOString(),
  };
  return commitState(stamped);
}

function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  const unsubscribeExternal = activeAdapter.subscribe?.((next) => {
    memoryState = next;
    hasHydratedFromAdapter = true;
    notifyListeners();
  });

  return () => {
    listeners.delete(listener);
    unsubscribeExternal?.();
  };
}

function getClientSnapshot(): ClinicStoreState {
  return hydrateOnce();
}

function getServerSnapshot(): ClinicStoreState {
  return DEFAULT_CLINIC_STORE;
}

/** Props for the global ClinicStoreProvider wrapper. */
export interface ClinicStoreProviderProps {
  /** Subtree consuming shared clinic state. */
  children: ReactNode;
  /** Optional persistence adapter (defaults to localStorage + storage sync). */
  adapter?: ClinicStoreAdapter;
}

/**
 * Provides live-synced clinic state across `/` and `/admin` with `localStorage`
 * persistence and cross-tab `storage` event propagation. Hydration-safe via
 * `useSyncExternalStore`.
 */
export function ClinicStoreProvider({
  children,
  adapter,
}: ClinicStoreProviderProps) {
  useEffect(() => {
    if (!adapter || adapter === activeAdapter) return;
    activeAdapter = adapter;
    hasHydratedFromAdapter = false;
    hydrateOnce();
    notifyListeners();
  }, [adapter]);

  const state = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const dismissStorageWarning = useCallback(() => {
    setStorageWarning(null);
  }, []);

  const applySaveOutcome = useCallback((result: ClinicStoreSaveResult) => {
    if (!result.ok) {
      setStorageWarning(result.message);
    } else {
      setStorageWarning(null);
    }
  }, []);

  const runUpdate = useCallback(
    (updater: (prev: ClinicStoreState) => ClinicStoreState) => {
      applySaveOutcome(updateState(updater));
    },
    [applySaveOutcome],
  );

  const updateLiveQueue = useCallback((patch: Partial<LiveQueueState>) => {
    runUpdate((prev) => ({
      ...prev,
      liveQueue: applyLiveQueuePatch(prev.liveQueue, patch),
    }));
  }, [runUpdate]);

  const applyQueuePreset = useCallback((presetId: QueuePresetId) => {
    const preset = QUEUE_PRESETS[presetId];
    runUpdate((prev) => ({
      ...prev,
      liveQueue: applyLiveQueuePatch(prev.liveQueue, { ...preset.patch }),
    }));
  }, [runUpdate]);

  const updateCompliance = useCallback(
    (patch: Partial<ClinicComplianceSettings>) => {
      runUpdate((prev) => ({
        ...prev,
        compliance: applyCompliancePatch(prev.compliance, patch),
      }));
    },
    [runUpdate],
  );

  const updateQueueSchedule = useCallback(
    (patch: Partial<QueueScheduleSettings>) => {
      runUpdate((prev) => ({
        ...prev,
        queueSchedule: applyQueueSchedulePatch(prev.queueSchedule, patch),
      }));
    },
    [runUpdate],
  );

  const updateProfile = useCallback((patch: Partial<ClinicProfile>) => {
    runUpdate((prev) => ({
      ...prev,
      profile: applyProfilePatch(prev.profile, patch),
    }));
  }, [runUpdate]);

  const updateSlotAvailability = useCallback(
    (slotId: string, availability: SlotAvailability) => {
      if (!isValidSlotAvailability(availability)) return;
      runUpdate((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.id === slotId ? { ...slot, availability } : slot,
        ),
      }));
    },
    [runUpdate],
  );

  const updateProcedure = useCallback(
    (id: string, patch: Partial<Omit<ClinicProcedure, "id">>) => {
      runUpdate((prev) => ({
        ...prev,
        procedures: prev.procedures.map((proc) =>
          proc.id === id ? applyProcedurePatch(proc, patch) : proc,
        ),
      }));
    },
    [runUpdate],
  );

  const toggleProcedureVisibility = useCallback((id: string) => {
    runUpdate((prev) => ({
      ...prev,
      procedures: prev.procedures.map((proc) =>
        proc.id === id ? { ...proc, visible: !proc.visible } : proc,
      ),
    }));
  }, [runUpdate]);

  const addProcedure = useCallback(
    (input: NewProcedureInput): ClinicProcedure => {
      const current = hydrateOnce();
      const titleEn =
        sanitizeStoredText(input.title.en, STORE_LIMITS.procedureTitle) ||
        "Procedure";
      const safeFee = Number.isFinite(input.startingFee)
        ? Math.min(STORE_LIMITS.maxFee, Math.max(0, Math.round(input.startingFee)))
        : 0;
      const procedure: ClinicProcedure = {
        id: createStoreId("proc"),
        code:
          sanitizeStoredText(input.code ?? "", STORE_LIMITS.code) ||
          getNextProcedureCode(current.procedures),
        category: isValidProcedureCategory(input.category)
          ? input.category
          : "diagnostics",
        startingFee: safeFee,
        title: {
          en: titleEn,
          mr:
            sanitizeStoredText(input.title.mr, STORE_LIMITS.procedureTitle) ||
            titleEn,
          hi:
            sanitizeStoredText(input.title.hi, STORE_LIMITS.procedureTitle) ||
            titleEn,
        },
        note: {
          en:
            sanitizeStoredText(
              input.note?.en ?? "",
              STORE_LIMITS.procedureNote,
            ) || "Clinical assessment and care plan",
          mr:
            sanitizeStoredText(
              input.note?.mr ?? "",
              STORE_LIMITS.procedureNote,
            ) || "तपासणी व उपचार मार्गदर्शन",
          hi:
            sanitizeStoredText(
              input.note?.hi ?? "",
              STORE_LIMITS.procedureNote,
            ) || "जांच और उपचार परामर्श",
        },
        visible: typeof input.visible === "boolean" ? input.visible : true,
      };

      runUpdate((prev) => ({
        ...prev,
        procedures:
          prev.procedures.length >= STORE_LIMITS.maxProcedures
            ? prev.procedures
            : [...prev.procedures, procedure],
      }));

      return procedure;
    },
    [runUpdate],
  );

  const deleteProcedure = useCallback((id: string) => {
    runUpdate((prev) => ({
      ...prev,
      procedures: prev.procedures.filter((proc) => proc.id !== id),
    }));
  }, [runUpdate]);

  const addAppointment = useCallback(
    (input: NewAppointmentInput): AppointmentRecord => {
      const current = hydrateOnce();
      const rawCount = Number.isFinite(input.patientCount)
        ? input.patientCount
        : 1;
      const patientCount = Math.max(
        1,
        Math.min(STORE_LIMITS.maxPatientCount, Math.round(rawCount)),
      );
      const safeTreatment =
        sanitizeStoredText(input.treatment, STORE_LIMITS.treatment) ||
        "Consultation";
      const fee =
        input.estimatedFee !== undefined && Number.isFinite(input.estimatedFee)
          ? Math.min(
              STORE_LIMITS.maxFee,
              Math.max(0, Math.round(input.estimatedFee)),
            )
          : estimateTreatmentFee(
              safeTreatment,
              current.procedures,
              patientCount,
            );
      const cleanNotes = sanitizeStoredText(
        input.notes ?? "",
        STORE_LIMITS.notes,
      );

      const record: AppointmentRecord = {
        id: createStoreId("apt"),
        patientName: sanitizeStoredText(
          input.patientName,
          STORE_LIMITS.patientName,
        ),
        patientPhone: sanitizeStoredText(
          input.patientPhone,
          STORE_LIMITS.patientPhone,
        ),
        treatment: safeTreatment,
        dateLabel:
          sanitizeStoredText(input.dateLabel, STORE_LIMITS.dateLabel) || "Today",
        slotId: sanitizeStoredText(input.slotId, STORE_LIMITS.slotId),
        slotLabel:
          sanitizeStoredText(input.slotLabel, STORE_LIMITS.slotLabel) ||
          "10:30 AM",
        patientCount,
        estimatedFee: fee,
        status: isValidAppointmentStatus(input.status)
          ? input.status
          : "Pending",
        source: input.source === "walk-in" ? "walk-in" : "website",
        notes: cleanNotes || undefined,
        createdAt: new Date().toISOString(),
      };

      runUpdate((prev) => ({
        ...prev,
        appointments: [record, ...prev.appointments].slice(
          0,
          STORE_LIMITS.maxAppointments,
        ),
      }));

      return record;
    },
    [runUpdate],
  );

  const updateAppointmentStatus = useCallback(
    (id: string, status: AppointmentStatus) => {
      if (!isValidAppointmentStatus(status)) return;
      runUpdate((prev) => ({
        ...prev,
        appointments: prev.appointments.map((apt) =>
          apt.id === id ? { ...apt, status } : apt,
        ),
      }));
    },
    [runUpdate],
  );

  const deleteAppointment = useCallback((id: string) => {
    runUpdate((prev) => ({
      ...prev,
      appointments: prev.appointments.filter((apt) => apt.id !== id),
    }));
  }, [runUpdate]);

  const addPrivateFeedback = useCallback(
    (input: NewPrivateFeedbackInput): PrivateFeedback => {
      const rating: FeedbackRating =
        input.rating === 1 || input.rating === 2 ? input.rating : 3;
      const record: PrivateFeedback = {
        id: createStoreId("fb"),
        patientName:
          sanitizeStoredText(input.patientName, STORE_LIMITS.patientName) ||
          "Patient",
        phone:
          sanitizeStoredText(input.phone, STORE_LIMITS.patientPhone) || "",
        rating,
        message:
          sanitizeMessageText(input.message, STORE_LIMITS.feedbackMessage) ||
          "",
        createdAt: new Date().toISOString(),
        status: "unread",
      };

      runUpdate((prev) => ({
        ...prev,
        privateFeedbacks: [
          record,
          ...prev.privateFeedbacks,
        ].slice(0, STORE_LIMITS.maxPrivateFeedbacks),
      }));

      return record;
    },
    [runUpdate],
  );

  const toggleFeedbackStatus = useCallback((id: string) => {
    runUpdate((prev) => ({
      ...prev,
      privateFeedbacks: prev.privateFeedbacks.map((fb) =>
        fb.id === id
          ? { ...fb, status: fb.status === "unread" ? "resolved" : "unread" }
          : fb,
      ),
    }));
  }, [runUpdate]);

  const deleteFeedback = useCallback((id: string) => {
    runUpdate((prev) => ({
      ...prev,
      privateFeedbacks: prev.privateFeedbacks.filter((fb) => fb.id !== id),
    }));
  }, [runUpdate]);

  const addQuickSendLogEntry = useCallback(
    (entry: Omit<QuickSendLogEntry, "id" | "createdAt">) => {
      if (!isValidIndianPhone10(entry.phone10)) return;
      const record: QuickSendLogEntry = {
        id: createStoreId("qsl"),
        patientName:
          sanitizeStoredText(entry.patientName, STORE_LIMITS.patientName) ||
          "Patient",
        phone10: entry.phone10,
        template: isValidCareTemplate(entry.template)
          ? entry.template
          : "followup",
        createdAt: new Date().toISOString(),
      };

      runUpdate((prev) => ({
        ...prev,
        quickSendLog: [record, ...prev.quickSendLog].slice(
          0,
          STORE_LIMITS.maxQuickSendLog,
        ),
      }));
    },
    [runUpdate],
  );

  const addSmileCase = useCallback(
    (input: NewSmileCaseInput): SmileCase | null => {
      const current = hydrateOnce();
      if (current.smileCases.length >= STORE_LIMITS.maxSmileCases) {
        return null;
      }
      if (
        !isSafeStoredSmileImage(input.beforeImage) ||
        !isSafeStoredSmileImage(input.afterImage)
      ) {
        return null;
      }
      const beforeImage = input.beforeImage.trim();
      const afterImage = input.afterImage.trim();
      const title =
        sanitizeStoredText(input.title, STORE_LIMITS.smileTitle) ||
        "Clinical Case";
      const record: SmileCase = {
        id: createStoreId("smile"),
        title,
        treatmentCategory:
          sanitizeStoredText(
            input.treatmentCategory,
            STORE_LIMITS.smileCategory,
          ) || "Dental Implants",
        durationLabel:
          sanitizeStoredText(input.durationLabel, STORE_LIMITS.smileDuration) ||
          "2 Visits",
        clinicalNote: sanitizeMessageText(
          input.clinicalNote,
          STORE_LIMITS.smileNote,
        ),
        beforeImage,
        afterImage,
        isDemoCase:
          typeof input.isDemoCase === "boolean"
            ? input.isDemoCase
            : isTrustedDemoSmileImage(beforeImage) &&
              isTrustedDemoSmileImage(afterImage),
      };

      runUpdate((prev) => ({
        ...prev,
        smileCases:
          prev.smileCases.length >= STORE_LIMITS.maxSmileCases
            ? prev.smileCases
            : [...prev.smileCases, record],
      }));

      return record;
    },
    [runUpdate],
  );

  const updateSmileCase = useCallback(
    (id: string, patch: Partial<Omit<SmileCase, "id">>) => {
      runUpdate((prev) => ({
        ...prev,
        smileCases: prev.smileCases.map((item) =>
          item.id === id ? applySmileCasePatch(item, patch) : item,
        ),
      }));
    },
    [runUpdate],
  );

  const deleteSmileCase = useCallback(
    (id: string) => {
      runUpdate((prev) => ({
        ...prev,
        smileCases: prev.smileCases.filter((item) => item.id !== id),
      }));
    },
    [runUpdate],
  );

  const toggleSmileGallery = useCallback(
    (enabled?: boolean) => {
      runUpdate((prev) => ({
        ...prev,
        smileGalleryEnabled:
          typeof enabled === "boolean" ? enabled : !prev.smileGalleryEnabled,
      }));
    },
    [runUpdate],
  );

  const resetDemoData = useCallback(() => {
    applySaveOutcome(
      commitState(cloneDefaultClinicStore(new Date().toISOString())),
    );
  }, [applySaveOutcome]);

  const unreadFeedbackCount = useMemo(
    () =>
      state.privateFeedbacks.reduce(
        (count, fb) => (fb.status === "unread" ? count + 1 : count),
        0,
      ),
    [state.privateFeedbacks],
  );

  const value = useMemo<ClinicStoreContextValue>(
    () => ({
      state,
      liveQueue: state.liveQueue,
      profile: state.profile,
      slots: state.slots,
      procedures: state.procedures,
      appointments: state.appointments,
      compliance: state.compliance,
      queueSchedule: state.queueSchedule,
      privateFeedbacks: state.privateFeedbacks,
      quickSendLog: state.quickSendLog,
      smileGalleryEnabled: state.smileGalleryEnabled,
      smileCases: state.smileCases,
      storageWarning,
      dismissStorageWarning,
      unreadFeedbackCount,
      updateLiveQueue,
      applyQueuePreset,
      updateCompliance,
      updateQueueSchedule,
      updateProfile,
      updateSlotAvailability,
      updateProcedure,
      toggleProcedureVisibility,
      addProcedure,
      deleteProcedure,
      addAppointment,
      updateAppointmentStatus,
      deleteAppointment,
      addPrivateFeedback,
      toggleFeedbackStatus,
      deleteFeedback,
      addQuickSendLogEntry,
      addSmileCase,
      updateSmileCase,
      deleteSmileCase,
      toggleSmileGallery,
      resetDemoData,
    }),
    [
      state,
      storageWarning,
      dismissStorageWarning,
      unreadFeedbackCount,
      updateLiveQueue,
      applyQueuePreset,
      updateCompliance,
      updateQueueSchedule,
      updateProfile,
      updateSlotAvailability,
      updateProcedure,
      toggleProcedureVisibility,
      addProcedure,
      deleteProcedure,
      addAppointment,
      updateAppointmentStatus,
      deleteAppointment,
      addPrivateFeedback,
      toggleFeedbackStatus,
      deleteFeedback,
      addQuickSendLogEntry,
      addSmileCase,
      updateSmileCase,
      deleteSmileCase,
      toggleSmileGallery,
      resetDemoData,
    ],
  );

  return (
    <ClinicStoreContext.Provider value={value}>
      {children}
    </ClinicStoreContext.Provider>
  );
}

/**
 * Consume the shared live clinic store inside client components.
 * Throws if invoked outside `<ClinicStoreProvider>`.
 */
export function useClinicStore(): ClinicStoreContextValue {
  const context = useContext(ClinicStoreContext);
  if (!context) {
    throw new Error("useClinicStore must be used within a ClinicStoreProvider");
  }
  return context;
}
