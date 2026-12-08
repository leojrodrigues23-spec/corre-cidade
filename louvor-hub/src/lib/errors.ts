/** Converte erros do Supabase/rede em mensagens em português. */
type AnyError = { message?: string; code?: string; status?: number; name?: string } | null | undefined;

const KNOWN: [RegExp, string][] = [
  [/invalid login credentials/i, 'E-mail ou senha incorretos.'],
  [/provider is not enabled|unsupported provider/i, 'O login com Google ainda não foi ativado. Use e-mail e senha por enquanto.'],
  [/email not confirmed/i, 'Confirme seu e-mail pelo link que enviamos antes de entrar.'],
  [/user already registered/i, 'Já existe uma conta com este e-mail. Tente entrar.'],
  [/password should be at least/i, 'A senha precisa ter pelo menos 6 caracteres.'],
  [/unable to validate email|invalid email/i, 'E-mail inválido.'],
  [/rate limit|too many requests|security purposes/i, 'Muitas tentativas. Aguarde um pouco e tente de novo.'],
  [/row-level security|permission denied/i, 'Você não tem permissão para fazer isso.'],
  [/network request failed|failed to fetch|fetch failed|load failed/i, 'Sem conexão com a internet. Verifique e tente novamente.'],
  [/jwt expired|invalid jwt|refresh token/i, 'Sua sessão expirou. Entre novamente.'],
  [/payload too large|exceeded the maximum allowed size/i, 'Arquivo grande demais.'],
  [/mime type .* is not supported/i, 'Tipo de arquivo não suportado.'],
  [/duplicate key|unique/i, 'Esse registro já existe.'],
];

export function toFriendlyError(err: AnyError, fallback = 'Algo deu errado. Tente novamente.'): Error {
  const msg = err?.message ?? '';
  // Mensagens das nossas funções SQL já vêm em português
  if (err?.code === 'P0001' || err?.code === 'P0002' || /[ãçéêíóôú]/i.test(msg)) return new Error(msg || fallback);
  if (err?.code === '42501') return new Error('Você não tem permissão para fazer isso.');
  for (const [re, text] of KNOWN) if (re.test(msg)) return new Error(text);
  return new Error(fallback);
}

/** Lança o erro traduzido se houver; senão devolve o dado. */
export function unwrap<T>(res: { data: T; error: AnyError }, fallback?: string): NonNullable<T> {
  if (res.error) throw toFriendlyError(res.error, fallback);
  return res.data as NonNullable<T>;
}
