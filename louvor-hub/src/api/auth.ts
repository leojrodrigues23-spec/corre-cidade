import * as Linking from 'expo-linking';

import { toFriendlyError } from '@/lib/errors';
import { requireSupabase } from '@/lib/supabase';

/** URL de retorno do link mágico / confirmação de e-mail (louvorhub://auth/callback ou exp://…/--/auth/callback). */
export const authRedirectUrl = () => Linking.createURL('auth/callback');

export async function signInWithPassword(email: string, password: string) {
  const { error } = await requireSupabase().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw toFriendlyError(error, 'Não foi possível entrar.');
}

export async function signUp(fullName: string, email: string, password: string) {
  const { data, error } = await requireSupabase().auth.signUp({
    email: email.trim(),
    password,
    options: { data: { full_name: fullName.trim() }, emailRedirectTo: authRedirectUrl() },
  });
  if (error) throw toFriendlyError(error, 'Não foi possível criar a conta.');
  /** true quando o projeto exige confirmar o e-mail antes de entrar */
  return { needsConfirmation: !data.session };
}

export async function sendMagicLink(email: string) {
  const { error } = await requireSupabase().auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: authRedirectUrl(), shouldCreateUser: true },
  });
  if (error) throw toFriendlyError(error, 'Não foi possível enviar o link.');
}

export async function sendPasswordReset(email: string) {
  const { error } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: authRedirectUrl() });
  if (error) throw toFriendlyError(error, 'Não foi possível enviar o e-mail.');
}

/** Troca o código PKCE do link (…/auth/callback?code=…) por uma sessão. */
export async function completeAuthFromUrl(params: { code?: string; error_description?: string }) {
  if (params.error_description) throw new Error(decodeURIComponent(params.error_description.replace(/\+/g, ' ')));
  if (!params.code) throw new Error('Link inválido ou expirado. Peça um novo.');
  const { error } = await requireSupabase().auth.exchangeCodeForSession(params.code);
  if (error) throw toFriendlyError(error, 'Link inválido ou expirado. Peça um novo.');
}
