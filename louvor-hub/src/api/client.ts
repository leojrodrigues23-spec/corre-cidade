import { USE_SUPABASE } from '@/lib/env';

import { mockBackend } from './mockBackend';
import { supabaseBackend } from './supabaseBackend';
import type { Backend } from './types';

/** Supabase quando o .env está configurado; senão, dados de exemplo em memória. */
export const api: Backend = USE_SUPABASE ? supabaseBackend : mockBackend;
