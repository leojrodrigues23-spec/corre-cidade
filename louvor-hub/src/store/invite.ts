import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type InviteState = {
  /** Código vindo de um link de convite, usado assim que a pessoa entrar na conta. */
  pendingCode: string | null;
  setPendingCode: (code: string | null) => void;
};

/** Guarda o convite enquanto a pessoa cria a conta / confirma o e-mail / entra com Google. */
export const useInvite = create<InviteState>()(
  persist(
    (set) => ({
      pendingCode: null,
      setPendingCode: (pendingCode) => set({ pendingCode: pendingCode ? pendingCode.trim().toUpperCase() : null }),
    }),
    { name: 'louvorhub-invite', storage: createJSONStorage(() => AsyncStorage) },
  ),
);
