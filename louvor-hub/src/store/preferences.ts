import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { SongDisplayMode } from '@/lib/chords/display';
import { DEFAULT_TUNER, type TunerSelection } from '@/lib/tuner/instruments';

export type ChordNotation = 'letters' | 'solfege';
export type ThemePreference = 'light' | 'dark';

type PreferencesState = {
  theme: ThemePreference;
  chordNotation: ChordNotation;
  chordFontScale: number;
  rehearsalNotifications: boolean;
  chatNotifications: boolean;
  /** Token Expo Push deste aparelho (para remover ao sair). */
  pushToken: string | null;
  /** Antecedência do lembrete, em minutos. */
  reminderMinutes: number;
  /** Ministério ativo (usuário em vários ministérios). */
  activeMinistryId: string | null;
  /** Já viu a apresentação do primeiro acesso. */
  seenIntro: boolean;
  /** Data da última novidade vista (para o selo "Novo"). */
  lastSeenUpdateAt: string | null;
  /** Como cada tipo de músico vê a música (ex.: Vocal → só a letra). */
  songDisplayByInstrument: Record<string, SongDisplayMode>;
  /** Ver as músicas como um instrumento específico (null = pelas minhas funções). */
  songViewAs: string | null;
  /** Mostra os nomes das partes (Refrão, Ponte…). */
  showSectionLabels: boolean;
  /** Metrônomo: acentua o 1º tempo do compasso. */
  metronomeAccent: boolean;
  /** Metrônomo: tempos por compasso. */
  metronomeBeats: number;
  /** Metrônomo: volume do clique (0–1). */
  metronomeVolume: number;
  /** Afinador: instrumento, número de cordas e afinação escolhidos. */
  tuner: TunerSelection;
  /** Afinador: frequência do Lá (A4) de referência. */
  tunerA4: number;
  /** Metrônomo (ferramenta): último andamento e subdivisão usados. */
  toolBpm: number;
  toolSubdivision: number;
  setTuner: (patch: Partial<TunerSelection>) => void;
  setTunerA4: (hz: number) => void;
  setToolMetronome: (patch: Partial<Pick<PreferencesState, 'toolBpm' | 'toolSubdivision'>>) => void;
  setSongDisplay: (instrument: string, mode: SongDisplayMode) => void;
  setSongViewAs: (instrument: string | null) => void;
  setShowSectionLabels: (on: boolean) => void;
  setMetronome: (patch: Partial<Pick<PreferencesState, 'metronomeAccent' | 'metronomeBeats' | 'metronomeVolume'>>) => void;
  resetSongDisplay: () => void;
  setLastSeenUpdateAt: (v: string | null) => void;
  setSeenIntro: (v: boolean) => void;
  setActiveMinistry: (id: string | null) => void;
  setTheme: (theme: ThemePreference) => void;
  setChordNotation: (n: ChordNotation) => void;
  setChordFontScale: (scale: number) => void;
  setRehearsalNotifications: (on: boolean) => void;
  setChatNotifications: (on: boolean) => void;
  setPushToken: (token: string | null) => void;
  /** Aplica as preferências vindas do servidor (sem reenviar). */
  hydrateNotificationSettings: (s: { rehearsalNotifications: boolean; chatNotifications: boolean; reminderMinutes: number }) => void;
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
      chatNotifications: true,
      pushToken: null,
      reminderMinutes: 24 * 60,
      activeMinistryId: null,
      seenIntro: false,
      lastSeenUpdateAt: null,
      songDisplayByInstrument: {},
      songViewAs: null,
      showSectionLabels: true,
      metronomeAccent: true,
      metronomeBeats: 4,
      metronomeVolume: 0.8,
      tuner: DEFAULT_TUNER,
      tunerA4: 440,
      toolBpm: 100,
      toolSubdivision: 1,
      setTuner: (patch) => set((s) => ({ tuner: { ...s.tuner, ...patch } })),
      setTunerA4: (hz) => set({ tunerA4: Math.max(415, Math.min(466, Math.round(hz))) }),
      setToolMetronome: (patch) => set(patch),
      setSongDisplay: (instrument, mode) => set((s) => ({ songDisplayByInstrument: { ...s.songDisplayByInstrument, [instrument]: mode } })),
      setSongViewAs: (songViewAs) => set({ songViewAs }),
      setShowSectionLabels: (showSectionLabels) => set({ showSectionLabels }),
      setMetronome: (patch) => set(patch),
      resetSongDisplay: () => set({ songDisplayByInstrument: {}, songViewAs: null, showSectionLabels: true }),
      setLastSeenUpdateAt: (lastSeenUpdateAt) => set({ lastSeenUpdateAt }),
      setSeenIntro: (seenIntro) => set({ seenIntro }),
      setActiveMinistry: (activeMinistryId) => set({ activeMinistryId }),
      setTheme: (theme) => set({ theme }),
      setChordNotation: (chordNotation) => set({ chordNotation }),
      setChordFontScale: (scale) =>
        set({ chordFontScale: Math.min(CHORD_FONT_MAX, Math.max(CHORD_FONT_MIN, Math.round(scale * 10) / 10)) }),
      setRehearsalNotifications: (rehearsalNotifications) => set({ rehearsalNotifications }),
      setChatNotifications: (chatNotifications) => set({ chatNotifications }),
      setPushToken: (pushToken) => set({ pushToken }),
      hydrateNotificationSettings: (s) => set(s),
      setReminderMinutes: (reminderMinutes) => set({ reminderMinutes }),
    }),
    { name: 'louvorhub.preferences', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
