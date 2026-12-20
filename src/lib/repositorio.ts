import { lerEstadoAdaptacao, type EstadoAdaptacao } from '../engine/adaptacao';
import type { Resposta, Respostas } from '../engine/tipos';
import { QUESTIONARIO } from '../features/questionario/dados';
import { criarRepositorioSupabase } from './repositorio-supabase';
import { getSupabase, supabaseConfigurado } from './supabase';

// Onde o wizard guarda o que a pessoa responde. A tela só conhece esta interface: a S08 usa a
// versão localStorage (abaixo) e a S10 troca pela versão Supabase sem mexer nas telas.
// Tudo é assíncrono porque a versão de verdade fala com o banco.

/** O que o wizard precisa para continuar de onde parou. */
export interface RascunhoPerfil {
  id: string;
  /** Respostas por id de pergunta (formato do motor). */
  respostas: Respostas;
  /** Pergunta em que a pessoa estava; `null` = ainda não começou. */
  perguntaAtual: string | null;
  /** O que a camada 3 já fez neste perfil (sugestão feita, leitura sozinha); ausente = nada ainda. */
  adaptacao?: EstadoAdaptacao;
  /** Data ISO 8601 da última gravação. */
  atualizadoEm: string;
}

export interface RepositorioPerfil {
  /** Cria um perfil vazio e devolve o id. */
  criar(): Promise<string>;
  /** `null` = não existe (ou foi apagado). */
  carregar(id: string): Promise<RascunhoPerfil | null>;
  /** Grava (ou apaga, com `undefined`) a resposta de uma pergunta. */
  salvarResposta(id: string, perguntaId: string, resposta: Resposta | undefined): Promise<void>;
  /** Grava em que pergunta a pessoa está, para recarregar a página e voltar nela. */
  salvarPosicao(id: string, perguntaId: string | null): Promise<void>;
  /** Grava o que a camada 3 decidiu com a pessoa (aceitou ou recusou a sugestão, parou a leitura). */
  salvarAdaptacao(id: string, estado: EstadoAdaptacao): Promise<void>;
  /** Apaga tudo (ex.: responsável não autorizou guardar os dados de uma criança). */
  apagar(id: string): Promise<void>;
  /**
   * Fim da abertura (camadas 0–2). Na versão Supabase é aqui que o perfil nasce no banco
   * (`criar_perfil`), com as respostas da abertura, e o rascunho local some. Devolve o id
   * definitivo, que vai na rota `/perfil/:id/questionario`. Na versão local o id não muda.
   */
  concluirAbertura(id: string): Promise<string>;
}

/** O pedaço do `localStorage` que a versão local usa (nos testes, um objeto qualquer). */
export type Armazenamento = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const PREFIXO = 'sou-assim:perfil:';

function novoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Versão localStorage: um item JSON por perfil, chave `sou-assim:perfil:<id>`. */
export function criarRepositorioLocal(
  armazenamento: Armazenamento,
  /** Prefixo dos ids novos: a versão Supabase usa um para distinguir rascunho de perfil do banco. */
  prefixoId = '',
): RepositorioPerfil {
  function ler(id: string): RascunhoPerfil | null {
    const bruto = armazenamento.getItem(PREFIXO + id);
    if (bruto === null) return null;
    try {
      const r = JSON.parse(bruto) as RascunhoPerfil;
      return {
        ...r,
        id,
        respostas: r.respostas ?? {},
        perguntaAtual: r.perguntaAtual ?? null,
        adaptacao: lerEstadoAdaptacao(r.adaptacao),
      };
    } catch {
      return null;
    }
  }

  function gravar(r: RascunhoPerfil) {
    armazenamento.setItem(
      PREFIXO + r.id,
      JSON.stringify({ ...r, atualizadoEm: new Date().toISOString() }),
    );
  }

  function exigir(id: string): RascunhoPerfil {
    const r = ler(id);
    if (!r) throw new Error(`Perfil ${id} não encontrado.`);
    return r;
  }

  return {
    async criar() {
      const id = prefixoId + novoId();
      gravar({ id, respostas: {}, perguntaAtual: null, atualizadoEm: '' });
      return id;
    },
    async carregar(id) {
      return ler(id);
    },
    async salvarResposta(id, perguntaId, resposta) {
      const r = exigir(id);
      const respostas = { ...r.respostas };
      if (resposta === undefined) delete respostas[perguntaId];
      else respostas[perguntaId] = resposta;
      gravar({ ...r, respostas });
    },
    async salvarPosicao(id, perguntaId) {
      gravar({ ...exigir(id), perguntaAtual: perguntaId });
    },
    async salvarAdaptacao(id, estado) {
      gravar({ ...exigir(id), adaptacao: estado });
    },
    async apagar(id) {
      armazenamento.removeItem(PREFIXO + id);
    },
    async concluirAbertura(id) {
      return id;
    },
  };
}

/** Memória simples, para quando o navegador bloqueia o localStorage (aba anônima, por exemplo). */
function armazenamentoEmMemoria(): Armazenamento {
  const mapa = new Map<string, string>();
  return {
    getItem: (k) => mapa.get(k) ?? null,
    setItem: (k, v) => void mapa.set(k, v),
    removeItem: (k) => void mapa.delete(k),
  };
}

function armazenamentoDoNavegador(): Armazenamento {
  try {
    const teste = '__sou-assim-teste__';
    window.localStorage.setItem(teste, '1');
    window.localStorage.removeItem(teste);
    return window.localStorage;
  } catch {
    return armazenamentoEmMemoria();
  }
}

const armazenamentoPadrao =
  typeof window === 'undefined' ? armazenamentoEmMemoria() : armazenamentoDoNavegador();

/** Prefixo do id de um rascunho da abertura (ainda só neste aparelho, sem perfil no banco). */
export const PREFIXO_RASCUNHO = 'rascunho-';
const SUFIXO_PERFIL_CRIADO = ':perfil-criado';

/** Apaga os rascunhos da abertura guardados neste aparelho (ao sair da conta: o nome fica lá). */
export function apagarRascunhosLocais(): void {
  try {
    const chaves: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k?.startsWith(PREFIXO + PREFIXO_RASCUNHO)) chaves.push(k);
    }
    chaves.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Sem localStorage (aba anônima bloqueada): não há o que apagar.
  }
}

/** Uma abertura começada e não terminada, guardada neste aparelho. */
export interface RascunhoGuardado {
  id: string;
  /** Data ISO 8601 da última gravação. */
  atualizadoEm: string;
}

/**
 * Aberturas começadas neste aparelho que ainda não viraram perfil (a mais recente primeiro).
 * Entram as que têm resposta e, das vazias (quem parou na primeira pergunta), só a mais recente:
 * abrir `/perfil/novo` várias vezes e sair não empilha itens na lista.
 */
export function listarRascunhosLocais(): RascunhoGuardado[] {
  const comResposta: RascunhoGuardado[] = [];
  let vazioRecente: RascunhoGuardado | null = null;
  let total = 0;
  try {
    total = window.localStorage.length;
  } catch {
    return [];
  }
  for (let i = 0; i < total; i += 1) {
    try {
      const chave = window.localStorage.key(i);
      if (!chave?.startsWith(PREFIXO + PREFIXO_RASCUNHO)) continue;
      // `<rascunho>:perfil-criado` guarda só o id do perfil já criado, não um rascunho.
      if (chave.endsWith(SUFIXO_PERFIL_CRIADO)) continue;
      const bruto = window.localStorage.getItem(chave);
      if (bruto === null) continue;
      const r = JSON.parse(bruto) as Partial<RascunhoPerfil>;
      const item = { id: chave.slice(PREFIXO.length), atualizadoEm: r.atualizadoEm ?? '' };
      if (Object.keys(r.respostas ?? {}).length > 0) comResposta.push(item);
      else if (vazioRecente === null || item.atualizadoEm > vazioRecente.atualizadoEm) {
        vazioRecente = item;
      }
    } catch {
      // Item ilegível: só ele fica de fora.
    }
  }
  const achados = vazioRecente ? [...comResposta, vazioRecente] : comResposta;
  return achados.sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
}

/**
 * Repositório que as telas usam. Com o Supabase configurado, a abertura fica num rascunho local
 * e o perfil nasce no banco ao fim dela; sem `.env.local` (e nos testes) vale só a versão local.
 */
export const repositorioPerfil: RepositorioPerfil = supabaseConfigurado
  ? criarRepositorioSupabase({
      cliente: getSupabase(),
      rascunhos: criarRepositorioLocal(armazenamentoPadrao, PREFIXO_RASCUNHO),
      armazenamento: armazenamentoPadrao,
      secaoDe: (perguntaId) =>
        QUESTIONARIO.perguntas.find((p) => p.id === perguntaId)?.secao ?? 'abertura',
    })
  : criarRepositorioLocal(armazenamentoPadrao);
