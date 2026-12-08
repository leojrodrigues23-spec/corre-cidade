import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { toFriendlyError } from '@/lib/errors';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/env';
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

/**
 * Entrar com Google (OAuth com PKCE pelo Supabase).
 * Navegador: redireciona e volta em /auth/callback. App: abre a tela do Google e volta pelo link do app.
 * @returns false se a pessoa cancelou.
 */
export async function signInWithGoogle(): Promise<boolean> {
  const sb = requireSupabase();
  if (!(await isGoogleEnabled())) {
    throw new Error('O login com Google ainda não foi ativado. Use e-mail e senha por enquanto.');
  }
  if (Platform.OS === 'web') {
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) throw toFriendlyError(error, 'Não foi possível entrar com o Google.');
    return true; // o navegador sai da página e volta já logado
  }
  const redirectTo = authRedirectUrl();
  const { data, error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } });
  if (error || !data?.url) throw toFriendlyError(error, 'Não foi possível entrar com o Google.');
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type !== 'success') return false;
  const { queryParams } = Linking.parse(res.url);
  await completeAuthFromUrl({
    code: typeof queryParams?.code === 'string' ? queryParams.code : undefined,
    error_description: typeof queryParams?.error_description === 'string' ? queryParams.error_description : undefined,
  });
  return true;
}

/** Consulta as configurações públicas do Supabase Auth para saber se o Google está ligado. */
async function isGoogleEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } });
    const json = await res.json();
    return Boolean(json?.external?.google);
  } catch {
    return true; // sem resposta: tenta mesmo assim e deixa o erro real aparecer
  }
}
