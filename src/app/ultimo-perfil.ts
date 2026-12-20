import { useCallback, useEffect, useReducer } from 'react';
import { matchPath } from 'react-router';

// Último perfil aberto pelo dono (S59): "Meu perfil" e "Comunicar agora" do topo levam a ele.
// Fica só neste aparelho (localStorage), sem nada de sensível: é só o código do perfil. Se o
// armazenamento estiver bloqueado, o app funciona igual, só sem esses dois atalhos.

export const CHAVE_ULTIMO_PERFIL = 'ultimo-perfil';

// Só aceita código com cara de código (o que vem da rota ou do armazenamento vira endereço de link).
const CODIGO_VALIDO = /^[A-Za-z0-9_-]{1,80}$/;

/** O código do perfil na rota `/perfil/:id` (e nas telas dele), ou `null` fora delas. */
export function idDoPerfilNaRota(pathname: string): string | null {
  const id = matchPath({ path: '/perfil/:id/*' }, pathname)?.params.id;
  return id && id !== 'novo' && CODIGO_VALIDO.test(id) ? id : null;
}

/**
 * O código guardado vem junto com o id de quem o guardou: se outra pessoa entra no mesmo aparelho,
 * o atalho dela não aponta para o perfil da anterior. O formato antigo (só o código, sem dono) é
 * ignorado sem erro.
 */
export function lerUltimoPerfil(usuarioId: string | null): string | null {
  if (!usuarioId) return null;
  try {
    const bruto = window.localStorage.getItem(CHAVE_ULTIMO_PERFIL);
    if (!bruto) return null;
    const dado: unknown = JSON.parse(bruto);
    if (typeof dado !== 'object' || dado === null) return null;
    const { id, usuario } = dado as Record<string, unknown>;
    if (usuario !== usuarioId) return null;
    return typeof id === 'string' && CODIGO_VALIDO.test(id) ? id : null;
  } catch {
    // Sem armazenamento ou valor ilegível (inclui o formato antigo, que não é JSON).
    return null;
  }
}

function guardarUltimoPerfil(id: string, usuarioId: string): void {
  try {
    window.localStorage.setItem(CHAVE_ULTIMO_PERFIL, JSON.stringify({ id, usuario: usuarioId }));
  } catch {
    // Sem armazenamento: segue sem lembrar.
  }
}

function apagarUltimoPerfil(): void {
  try {
    window.localStorage.removeItem(CHAVE_ULTIMO_PERFIL);
  } catch {
    // Sem armazenamento: nada a apagar.
  }
}

/**
 * Lembra o último perfil aberto por quem está logado. Devolve o código (ou `null`) e uma função
 * para esquecer, usada ao sair da conta (outra pessoa pode usar o mesmo aparelho depois).
 */
export function useUltimoPerfil(pathname: string, logado: boolean, usuarioId: string | null) {
  const [, redesenhar] = useReducer((n: number) => n + 1, 0);
  const naRota = logado && usuarioId ? idDoPerfilNaRota(pathname) : null;

  useEffect(() => {
    if (naRota && usuarioId) guardarUltimoPerfil(naRota, usuarioId);
  }, [naRota, usuarioId]);

  const esquecer = useCallback(() => {
    apagarUltimoPerfil();
    redesenhar();
  }, []);

  // Na tela de um perfil vale o dessa tela; nas outras, o que ficou guardado.
  return { id: naRota ?? lerUltimoPerfil(usuarioId), esquecer };
}
