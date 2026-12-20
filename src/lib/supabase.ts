import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigurado = Boolean(url && anonKey);

let cliente: SupabaseClient | null = null;

// O cliente é criado na primeira vez que alguém precisa dele. Assim as telas que
// não usam banco (página inicial, créditos) abrem mesmo sem o .env.local.
export function getSupabase(): SupabaseClient {
  if (!url || !anonKey) {
    throw new Error(
      'Supabase não configurado: crie o arquivo .env.local com VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (veja .env.example).',
    );
  }
  cliente ??= createClient(url, anonKey);
  return cliente;
}
