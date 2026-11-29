import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ChordNotation = 'letters' | 'solfege';
export type ThemePreference = 'light' | 'dark';

type PreferencesState = {
  theme: ThemePreference;
  chordNotation: ChordNotation;
  chordFontScale: number;
  rehearsalNotifications: boolean;
  /** Antecedência do lembrete, em minutos. */
  reminderMinutes: number;
  /** Ministério ativo (usuário em vários ministérios). */
  activeMinistryId: string | null;
  setActiveMinistry: (id: string | null) => void;
  setTheme: (theme: ThemePreference) => void;
  setChordNotation: (n: ChordNotation) => void;
  setChordFontScale: (scale: number) => void;
  setRehearsalNotifications: (on: boolean) => void;
  setReminderMinutes: (min: number) => void;
};

export const CHORD_FONT_MIN = 0.8;
export const CHORD_FONT_MAX = 1.6;

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'light',
      chordNotation: 'letters',
      chordFontScale: 1,
      rehearsalNotifications: true,
      reminderMinutes: 24 * 60,
      activeMinistryId: null,
      setActiveMinistry: (activeMinistryId) => set({ activeMinistryId }),
      setTheme: (theme) => set({ theme }),
      setChordNotation: (chordNotation) => set({ chordNotation }),
      setChordFontScale: (scale) =>
        set({ chordFontScale: Math.min(CHORD_FONT_MAX, Math.max(CHORD_FONT_MIN, Math.round(scale * 10) / 10)) }),
      setRehearsalNotifications: (rehearsalNotifications) => set({ rehearsalNotifications }),
      setReminderMinutes: (reminderMinutes) => set({ reminderMinutes }),
    }),
    { name: 'louvorhub.preferences', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
