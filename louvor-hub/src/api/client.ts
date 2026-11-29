import { mockBackend } from './mockBackend';
import type { Backend } from './types';

/**
 * Backend ativo. Na etapa 3 o Supabase entra aqui quando as variáveis
 * EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY estiverem definidas.
 */
export const api: Backend = mockBackend;
