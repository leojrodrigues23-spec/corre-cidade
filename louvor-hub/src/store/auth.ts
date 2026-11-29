import { create } from 'zustand';

import { USE_SUPABASE } from '@/lib/env';
import { supabase } from '@/lib/supabase';

type AuthState = {
  status: 'loading' | 'signed_out' | 'signed_in';
  userId: string | null;
  email: string | null;
};

/** Estado de autenticação. No modo de demonstração (sem Supabase) já começa logado. */
export const useAuth = create<AuthState>(() =>
  USE_SUPABASE ? { status: 'loading', userId: null, email: null } : { status: 'signed_in', userId: 'u-marcos', email: null },
);

let started = false;
/** Escuta o Supabase Auth e mantém o estado atualizado. Chame uma vez na raiz. */
export function startAuthListener(onChange?: () => void) {
  if (!supabase || started) return;
  started = true;
  supabase.auth.getSession().then(({ data }) => {
    const u = data.session?.user;
    useAuth.setState({ status: u ? 'signed_in' : 'signed_out', userId: u?.id ?? null, email: u?.email ?? null });
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    const u = session?.user;
    const prev = useAuth.getState().userId;
    useAuth.setState({ status: u ? 'signed_in' : 'signed_out', userId: u?.id ?? null, email: u?.email ?? null });
    if (prev !== (u?.id ?? null)) onChange?.();
  });
}
