import type { SupabaseClient } from '@supabase/supabase-js';

// Cliente Supabase falso, só para testes: grava cada chamada e devolve o que o teste mandar.
// Imita o encadeamento do PostgREST (`from().update().eq().select()`), que também é "esperável".

export type Operacao = 'select' | 'insert' | 'update' | 'upsert' | 'delete';

export interface Chamada {
  tabela: string;
  operacao: Operacao;
  dados?: unknown;
  filtros: [string, unknown][];
}

export interface Resposta {
  data: unknown;
  error: { message: string; code?: string } | null;
}

export type Responder = (chamada: Chamada) => Resposta;

export function vazio(): Resposta {
  return { data: null, error: null };
}

export function clienteFalso(responder: Responder, usuario = 'usuario-1') {
  const chamadas: Chamada[] = [];
  const rpcs: { nome: string; args: unknown }[] = [];

  function construtor(tabela: string) {
    const chamada: Chamada = { tabela, operacao: 'select', filtros: [] };
    let definida = false;
    const b: Record<string, unknown> = {};
    const definir = (operacao: Operacao, dados?: unknown) => {
      if (!definida) {
        chamada.operacao = operacao;
        chamada.dados = dados;
        definida = true;
      }
      return b;
    };
    b.select = () => definir('select');
    b.insert = (dados: unknown) => definir('insert', dados);
    b.update = (dados: unknown) => definir('update', dados);
    b.upsert = (dados: unknown) => definir('upsert', dados);
    b.delete = () => definir('delete');
    for (const filtro of ['eq', 'in']) {
      b[filtro] = (coluna: string, valor: unknown) => {
        chamada.filtros.push([coluna, valor]);
        return b;
      };
    }
    b.order = () => b;
    b.single = () => b;
    b.maybeSingle = () => b;
    b.then = (ok: (r: Resposta) => unknown, falha?: (e: unknown) => unknown) => {
      chamadas.push(chamada);
      return Promise.resolve(responder(chamada)).then(ok, falha);
    };
    return b;
  }

  const cliente = {
    auth: { getSession: async () => ({ data: { session: { user: { id: usuario } } } }) },
    from: (tabela: string) => construtor(tabela),
    rpc: (nome: string, args: unknown) => {
      rpcs.push({ nome, args });
      const r = responder({ tabela: `rpc:${nome}`, operacao: 'select', dados: args, filtros: [] });
      return Promise.resolve(r);
    },
  };

  return { cliente: cliente as unknown as SupabaseClient, chamadas, rpcs };
}
