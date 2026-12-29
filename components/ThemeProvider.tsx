"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { MotionConfig } from "framer-motion";

/** Supported visual themes matching docs/DESIGN_SYSTEM.md. */
export type ThemeMode = "dark" | "light";

const STORAGE_KEY = "aarogya-theme";
const listeners = new Set<() => void>();

function readDomTheme(): ThemeMode {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") === "light"
    ? "light"
    : "dark";
}

/**
 * Sync the document-level `<meta name="color-scheme">` hint to the active
 * theme so auto-dark / force-dark engines (Samsung Internet on Android)
 * never invert our hand-tuned dark UI, bright cyan accents, or white SVG
 * artwork. We narrow the static `dark light` declaration to the concrete
 * scheme currently in use.
 */
function syncColorSchemeMeta(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "color-scheme");
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", mode);
}

function applyDomTheme(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", mode);
  document.documentElement.classList.toggle("light", mode === "light");
  syncColorSchemeMeta(mode);
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    const next: ThemeMode = event.newValue === "light" ? "light" : "dark";
    applyDomTheme(next);
    notifyListeners();
  };

  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function getServerThemeSnapshot(): ThemeMode {
  return "dark";
}

/** Public API exposed by useTheme(). */
export interface ThemeContextValue {
  /** Currently active theme mode ("dark" = Spatial Dark, "light" = Clinical Light). */
  theme: ThemeMode;
  /** Convenience boolean matching theme === "light". */
  isLight: boolean;
  /** Set an explicit theme mode and persist it in localStorage. */
  setTheme: (next: ThemeMode) => void;
  /** Switch between Spatial Dark and Clinical Light modes. */
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Props for the application ThemeProvider wrapper. */
export interface ThemeProviderProps {
  /** Child tree rendered within the theme and reduced-motion context. */
  children: ReactNode;
}

/**
 * Provides instant, flicker-free Spatial Dark / Clinical Light switching
 * backed by the root `data-theme` attribute and localStorage, while honoring
 * OS reduced-motion preferences via Framer Motion's MotionConfig.
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    readDomTheme,
    getServerThemeSnapshot,
  );

  const setTheme = useCallback((next: ThemeMode) => {
    applyDomTheme(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors in restricted browsing contexts.
    }
    notifyListeners();
  }, []);

  const toggleTheme = useCallback(() => {
    const current = readDomTheme();
    setTheme(current === "dark" ? "light" : "dark");
  }, [setTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isLight: theme === "light",
      setTheme,
      toggleTheme,
    }),
    [theme, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeContext.Provider>
  );
}

/**
 * Access the current theme mode and toggle actions inside client components.
 * Throws if called outside a `<ThemeProvider>`.
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
