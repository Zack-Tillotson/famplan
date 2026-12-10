"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ThemeProvider } from "@mui/material/styles";
import { DEFAULT_THEME_ID, getEventTheme, type EventThemeId, type EventThemeSpec } from "./eventThemes";
import { buildTheme } from "./theme";

type Ctx = { themeId: EventThemeId; setThemeId: (id: EventThemeId) => void };

const EventThemeContext = createContext<Ctx>({ themeId: DEFAULT_THEME_ID, setThemeId: () => {} });

/**
 * One ThemeProvider for the whole app. Pages that belong to an event switch it with
 * useApplyEventTheme, and it goes back to the default when they leave.
 */
export function EventThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<EventThemeId>(DEFAULT_THEME_ID);
  const theme = useMemo(() => buildTheme(getEventTheme(themeId)), [themeId]);
  const value = useMemo(() => ({ themeId, setThemeId }), [themeId]);
  return (
    <EventThemeContext.Provider value={value}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </EventThemeContext.Provider>
  );
}

/** Applies an event's theme while the calling component is mounted. Unknown IDs mean the default. */
export function useApplyEventTheme(id: unknown): void {
  const { setThemeId } = useContext(EventThemeContext);
  const resolved = getEventTheme(id).id;
  useEffect(() => {
    setThemeId(resolved);
    return () => setThemeId(DEFAULT_THEME_ID);
  }, [resolved, setThemeId]);
}

/** The active event theme's details, for decoration such as the header symbols. */
export function useEventThemeSpec(): EventThemeSpec & { id: EventThemeId } {
  const { themeId } = useContext(EventThemeContext);
  return getEventTheme(themeId);
}
