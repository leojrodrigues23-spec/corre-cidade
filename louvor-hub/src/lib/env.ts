/** Configuração vinda do .env (variáveis EXPO_PUBLIC_* são embutidas no app). */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const EAS_PROJECT_ID = process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? '';

/** Usa o Supabase quando URL e chave existem (e o mock não foi forçado). */
export const USE_SUPABASE = !!SUPABASE_URL && !!SUPABASE_ANON_KEY && process.env.EXPO_PUBLIC_USE_MOCK !== '1';
