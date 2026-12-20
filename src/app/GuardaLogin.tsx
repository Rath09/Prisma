import { Navigate, Outlet, useLocation } from 'react-router';
import { supabaseConfigurado } from '../lib/supabase';
import { Carregando, useCarregando } from '../ui';
import { useSessao } from './sessao';

/**
 * Guarda das rotas que precisam de conta (`/perfil/*`, `/perfis`). Sem login, leva para `/entrar` e
 * a tela de entrada devolve a pessoa para onde ela queria ir. Sem Supabase configurado (dev sem
 * `.env.local` e testes) não há conta: deixa passar e o repositório usa só este aparelho.
 */
export function GuardaLogin() {
  const { carregando, logado } = useSessao();
  const local = useLocation();
  const mostrarCarregando = useCarregando(supabaseConfigurado && carregando);
  if (!supabaseConfigurado) return <Outlet />;
  if (mostrarCarregando) return <Carregando />;
  if (!logado)
    return <Navigate to="/entrar" replace state={{ de: local.pathname + local.search }} />;
  return <Outlet />;
}
