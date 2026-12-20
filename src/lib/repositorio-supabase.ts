import type { SupabaseClient } from '@supabase/supabase-js';
import { lerEstadoAdaptacao } from '../engine/adaptacao';
import {
  VALOR_NAO_SEI,
  VALOR_PULOU,
  type Origem,
  type Resposta,
  type Respostas,
} from '../engine/tipos';
import type { Json } from './database.types';
import type { RascunhoPerfil, RepositorioPerfil } from './repositorio';

// Versão Supabase do RepositorioPerfil (S10). Duas fases:
//  1. Abertura (A01–A13): fica num rascunho neste aparelho. Só quando ela acaba o perfil nasce no banco
//     (`criar_perfil`), com as respostas. Assim "Agora não" no consentimento (LGPD art. 14) não guarda
//     nada no servidor, e `criar_perfil` já recebe nome, idade, modo e meio da autorização.
//  2. Questionário: cada resposta vai direto para `respostas`; a posição vai em `preferencias.prefs`.

export const ID_QUEM_RESPONDE = 'A01_quem_responde';
export const ID_RELACAO = 'A02_relacao_ajudante';
export const ID_NOME = 'A03_nome';
export const ID_FAIXA = 'A04_faixa';
export const ID_CONSENTIMENTO_A05 = 'A05_consentimento';
export const ID_CONCORDANCIA = 'A06_concordancia_adulto';
export const ID_MEIO = 'A06a_meio_autorizacao';
export const ID_CONDICAO_A09 = 'A09_condicao';
export const ID_MOSTRAR_CONDICAO = 'A10_mostrar_condicao';

export type ModoPerfil = 'pessoa' | 'familia_autorizada' | 'familia_sem_autorizacao';

// ---------------------------------------------------------------- tradução respostas <-> banco

/** `valores` no banco: "Não sei" e "Pular" viram os valores especiais que o showIf já entende. */
export function valoresParaBanco(r: Resposta): string[] {
  if (r.nao_sei) return [VALOR_NAO_SEI];
  if (r.pulou) return [VALOR_PULOU];
  return r.valores;
}

export function respostaDoBanco(valores: Json | null, textoOutro: string | null): Resposta {
  const lista = Array.isArray(valores)
    ? valores.filter((v): v is string => typeof v === 'string')
    : [];
  const r: Resposta = { valores: lista.filter((v) => v !== VALOR_NAO_SEI && v !== VALOR_PULOU) };
  if (lista.includes(VALOR_NAO_SEI)) r.nao_sei = true;
  if (lista.includes(VALOR_PULOU)) r.pulou = true;
  if (textoOutro !== null) r.texto_outro = textoOutro;
  return r;
}

/** Primeiro valor de uma resposta de verdade (não "Não sei", não "Pular"). */
function primeiro(respostas: Respostas, id: string): string | undefined {
  const r = respostas[id];
  return r && !r.nao_sei && !r.pulou ? r.valores[0] : undefined;
}

/**
 * Quem escreveu: vem de A01. Quem não é dono (família) nunca grava 'eu' (regra 3; o banco também
 * recusa): se a criança "responde sozinha" na conta do responsável, vale "eu, com ajuda".
 */
export function origemDasRespostas(respostas: Respostas, ehDono: boolean): Origem {
  const quem = primeiro(respostas, ID_QUEM_RESPONDE);
  if (quem === 'familia') return 'familia';
  if (quem === 'eu_com_ajuda') return 'eu_com_ajuda';
  return ehDono ? 'eu' : 'eu_com_ajuda';
}

export interface DadosDoPerfil {
  nome_exibicao: string;
  faixa_etaria: 'ate11' | '12a17' | '18mais';
  modo: ModoPerfil;
  autorizacao_meio?: string[];
  consentimento_em?: string;
  relacao?: string;
  origem: Origem;
  ajudante_relacao: string | null;
  condicoes: string[];
  mostrar_condicao: boolean;
}

const FAIXAS = { crianca: 'ate11', adolescente: '12a17', adulto: '18mais' } as const;

/**
 * Argumentos de `criar_perfil` a partir das respostas da abertura (regras 1 e 2 do CLAUDE.md):
 * - até 11 anos: perfil de responsável (família), com o consentimento de A05;
 * - adulto com a família respondendo: só "autorizado" se A06 = sim e A06a tem o meio; "não conseguiu",
 *   "ainda não perguntamos" e sem resposta ficam `familia_sem_autorizacao` (não compartilha);
 * - idade em branco: tratada como adulto, o que, com a família respondendo, também não compartilha.
 */
export function dadosDoPerfil(respostas: Respostas, agora: Date = new Date()): DadosDoPerfil {
  const quem = primeiro(respostas, ID_QUEM_RESPONDE);
  const relacaoA02 = primeiro(respostas, ID_RELACAO);
  const faixaBruta = primeiro(respostas, ID_FAIXA);
  const faixa = (faixaBruta && FAIXAS[faixaBruta as keyof typeof FAIXAS]) || '18mais';
  const nome = (respostas[ID_NOME]?.texto_outro ?? '').trim().slice(0, 80) || 'Perfil sem nome';

  let modo: ModoPerfil = 'pessoa';
  let relacao: string | undefined;
  let meio: string[] | undefined;
  let consentimento: string | undefined;

  if (faixa === 'ate11') {
    modo = 'familia_autorizada';
    relacao = relacaoA02 ?? 'responsavel';
    if (primeiro(respostas, ID_CONSENTIMENTO_A05) === 'autorizo') {
      consentimento = agora.toISOString();
    }
  } else if (quem === 'familia') {
    relacao = relacaoA02 ?? 'familia';
    if (faixa === '12a17') {
      modo = 'familia_autorizada';
    } else {
      const lista = new Set(respostas[ID_MEIO]?.valores ?? []);
      if ((respostas[ID_MEIO]?.texto_outro ?? '').trim() !== '') lista.add('outro');
      meio = [...lista];
      modo =
        primeiro(respostas, ID_CONCORDANCIA) === 'sim' && meio.length > 0
          ? 'familia_autorizada'
          : 'familia_sem_autorizacao';
      if (modo !== 'familia_autorizada') meio = undefined;
    }
  }

  const origem = origemDasRespostas(respostas, modo === 'pessoa');
  return {
    nome_exibicao: nome,
    faixa_etaria: faixa,
    modo,
    autorizacao_meio: meio,
    consentimento_em: consentimento,
    relacao,
    origem,
    ajudante_relacao: origem === 'eu' ? null : (relacaoA02 ?? relacao ?? null),
    condicoes: (respostas[ID_CONDICAO_A09]?.valores ?? []).filter((v) => v !== 'prefiro_nao_dizer'),
    mostrar_condicao: primeiro(respostas, ID_MOSTRAR_CONDICAO) === 'mostrar',
  };
}

// ---------------------------------------------------------------- repositório

export interface OpcoesSupabase {
  cliente: SupabaseClient;
  /** Onde a abertura mora até o perfil nascer (ids com o prefixo `rascunho-`). */
  rascunhos: RepositorioPerfil;
  /** `secao` da pergunta no JSON (a coluna `respostas.secao_id`). */
  secaoDe: (perguntaId: string) => string;
  /**
   * Onde lembrar, neste aparelho, o perfil que `criar_perfil` já criou para um rascunho. Assim
   * recarregar a página depois de um erro em `concluirAbertura` não cria um segundo perfil.
   * Sem isto (ou com o armazenamento bloqueado) o id fica só na memória.
   */
  armazenamento?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
}

/**
 * Chave do id do perfil já criado para o rascunho `idRascunho`. Começa pelo mesmo prefixo dos
 * rascunhos (`sou-assim:perfil:rascunho-`), então `apagarRascunhosLocais` (sair da conta) a apaga.
 */
export function chavePerfilCriado(idRascunho: string): string {
  return `sou-assim:perfil:${idRascunho}:perfil-criado`;
}

function ehRascunho(id: string): boolean {
  return id.startsWith('rascunho-');
}

function exigir<T>(resultado: { data: T; error: { message: string } | null }): T {
  if (resultado.error) throw new Error(resultado.error.message);
  return resultado.data;
}

interface Contexto {
  modo: ModoPerfil;
  ehDono: boolean;
  respostas: Respostas;
}

export function criarRepositorioSupabase({
  cliente: sb,
  rascunhos,
  secaoDe,
  armazenamento,
}: OpcoesSupabase): RepositorioPerfil {
  // Linha de `respostas` de cada pergunta (mesma pessoa, sem acréscimo): `${perfil}|${pergunta}` -> id.
  const linhas = new Map<string, string>();
  const contextos = new Map<string, Contexto>();
  const promovidos = new Map<string, string>();
  const filas = new Map<string, Promise<unknown>>();

  function lerPromovido(idRascunho: string): string | undefined {
    const emMemoria = promovidos.get(idRascunho);
    if (emMemoria) return emMemoria;
    try {
      return armazenamento?.getItem(chavePerfilCriado(idRascunho)) ?? undefined;
    } catch {
      return undefined; // armazenamento bloqueado: vale só a memória
    }
  }

  function lembrarPromovido(idRascunho: string, perfilId: string) {
    promovidos.set(idRascunho, perfilId);
    try {
      armazenamento?.setItem(chavePerfilCriado(idRascunho), perfilId);
    } catch {
      // sem armazenamento: vale só nesta aba
    }
  }

  function esquecerPromovido(idRascunho: string) {
    promovidos.delete(idRascunho);
    try {
      armazenamento?.removeItem(chavePerfilCriado(idRascunho));
    } catch {
      // nada a apagar
    }
  }

  /** Uma gravação por vez para a mesma chave: dois toques seguidos não criam duas linhas. */
  function enfileirar<T>(chave: string, tarefa: () => Promise<T>): Promise<T> {
    const anterior = filas.get(chave) ?? Promise.resolve();
    const atual = anterior.catch(() => undefined).then(tarefa);
    filas.set(chave, atual);
    return atual;
  }

  async function usuarioId(): Promise<string> {
    const { data } = await sb.auth.getSession();
    const id = data.session?.user.id;
    if (!id) throw new Error('É preciso entrar na conta.');
    return id;
  }

  async function lerRespostas(perfilId: string, uid: string): Promise<Respostas> {
    const dados = exigir(
      await sb
        .from('respostas')
        .select('id, pergunta_id, valores, texto_outro')
        .eq('perfil_id', perfilId)
        .eq('autor_id', uid)
        .eq('e_acrescimo', false)
        .order('criado_em', { ascending: true }),
    );
    const respostas: Respostas = {};
    for (const l of dados ?? []) {
      respostas[l.pergunta_id as string] = respostaDoBanco(
        l.valores as Json | null,
        l.texto_outro as string | null,
      );
      linhas.set(`${perfilId}|${l.pergunta_id}`, l.id as string);
    }
    return respostas;
  }

  async function contexto(perfilId: string): Promise<Contexto> {
    const existente = contextos.get(perfilId);
    if (existente) return existente;
    const uid = await usuarioId();
    const perfil = exigir(await sb.from('perfis').select('modo').eq('id', perfilId).maybeSingle());
    if (!perfil) throw new Error('Perfil não encontrado.');
    const membro = exigir(
      await sb
        .from('membros')
        .select('papel')
        .eq('perfil_id', perfilId)
        .eq('user_id', uid)
        .maybeSingle(),
    );
    const respostas = await lerRespostas(perfilId, uid);
    const ctx: Contexto = {
      modo: perfil.modo as ModoPerfil,
      ehDono: membro?.papel === 'dono',
      respostas,
    };
    contextos.set(perfilId, ctx);
    return ctx;
  }

  /** `mostrar_condicao` só muda pela RPC; perfil sem autorização da pessoa não compartilha nada. */
  async function definirMostrarCondicao(perfilId: string, valor: boolean, modo: ModoPerfil) {
    if (modo === 'familia_sem_autorizacao') return;
    exigir(await sb.rpc('definir_mostrar_condicao', { perfil_id: perfilId, valor }));
  }

  /**
   * Sem `upsert` de propósito: o PostgREST põe todas as colunas enviadas, `perfil_id` também, no
   * `on conflict do update set`, e o grant de update de `preferencias` não inclui `perfil_id` (0001),
   * então o banco recusa com 403. Altera; se não havia linha, cria. Na fila do perfil, para duas
   * gravações seguidas (posição e condições) não tentarem criar a mesma linha.
   */
  function gravarPreferencias(perfilId: string, dados: Record<string, Json>) {
    return enfileirar(`${perfilId}|preferencias`, async () => {
      const alteradas = exigir(
        await sb.from('preferencias').update(dados).eq('perfil_id', perfilId).select('perfil_id'),
      );
      if (alteradas && alteradas.length > 0) return;
      exigir(await sb.from('preferencias').insert({ perfil_id: perfilId, ...dados }));
    });
  }

  /**
   * `preferencias.prefs` é um JSON só (posição e camada 3 moram nele) e o update troca o JSON inteiro.
   * Por isso guardamos aqui o que o perfil tem lá e cada gravação manda tudo junto: gravar a posição
   * não apaga o que a camada 3 decidiu, nem o contrário.
   */
  const prefsDoPerfil = new Map<string, Record<string, Json>>();

  function gravarPrefs(perfilId: string, parte: Record<string, Json>) {
    const juntas = { ...prefsDoPerfil.get(perfilId), ...parte };
    prefsDoPerfil.set(perfilId, juntas);
    return gravarPreferencias(perfilId, { prefs: juntas });
  }

  return {
    async criar() {
      return rascunhos.criar();
    },

    async carregar(id): Promise<RascunhoPerfil | null> {
      if (ehRascunho(id)) return rascunhos.carregar(id);
      const uid = await usuarioId();
      // Perfil de outra pessoa não aparece: a RLS devolve vazio, igual a "não existe".
      const perfil = exigir(await sb.from('perfis').select('id').eq('id', id).maybeSingle());
      if (!perfil) return null;
      const respostas = await lerRespostas(id, uid);
      const pref = exigir(
        await sb.from('preferencias').select('prefs').eq('perfil_id', id).maybeSingle(),
      );
      const guardadas =
        pref?.prefs && typeof pref.prefs === 'object' && !Array.isArray(pref.prefs)
          ? (pref.prefs as Record<string, Json>)
          : {};
      prefsDoPerfil.set(id, guardadas);
      const posicao = guardadas.posicao;
      return {
        id,
        respostas,
        perguntaAtual: typeof posicao === 'string' ? posicao : null,
        adaptacao: lerEstadoAdaptacao(guardadas.adaptacao),
        atualizadoEm: new Date().toISOString(),
      };
    },

    async salvarResposta(id, perguntaId, resposta) {
      if (ehRascunho(id)) return rascunhos.salvarResposta(id, perguntaId, resposta);
      return enfileirar(`${id}|${perguntaId}`, async () => {
        const ctx = await contexto(id);
        const chave = `${id}|${perguntaId}`;
        let linha = linhas.get(chave);
        if (resposta === undefined) {
          if (linha) exigir(await sb.from('respostas').delete().eq('id', linha));
          linhas.delete(chave);
          delete ctx.respostas[perguntaId];
          return;
        }
        const valores = valoresParaBanco(resposta);
        const textoOutro = resposta.texto_outro ?? null;
        if (linha) {
          exigir(
            await sb.from('respostas').update({ valores, texto_outro: textoOutro }).eq('id', linha),
          );
        } else {
          const origem = origemDasRespostas(ctx.respostas, ctx.ehDono);
          const nova = exigir(
            await sb
              .from('respostas')
              .insert({
                perfil_id: id,
                pergunta_id: perguntaId,
                secao_id: secaoDe(perguntaId),
                valores,
                texto_outro: textoOutro,
                origem,
                ajudante_relacao:
                  origem === 'eu' ? null : (primeiro(ctx.respostas, ID_RELACAO) ?? null),
                autor_id: await usuarioId(),
              })
              .select('id')
              .single(),
          );
          if (!nova) throw new Error('Não deu para salvar a resposta.');
          linha = nova.id as string;
          linhas.set(chave, linha);
        }
        ctx.respostas[perguntaId] = resposta;

        // Respostas que também moram em outro lugar do banco.
        if (perguntaId === ID_CONDICAO_A09) {
          const condicoes = resposta.valores.filter((v) => v !== 'prefiro_nao_dizer');
          await gravarPreferencias(id, { condicoes });
        } else if (perguntaId === ID_MOSTRAR_CONDICAO) {
          await definirMostrarCondicao(id, resposta.valores[0] === 'mostrar', ctx.modo);
        } else if (perguntaId === ID_NOME && (resposta.texto_outro ?? '').trim() !== '') {
          exigir(
            await sb
              .from('perfis')
              .update({ nome_exibicao: (resposta.texto_outro ?? '').trim().slice(0, 80) })
              .eq('id', id),
          );
        }
      });
    },

    async salvarPosicao(id, perguntaId) {
      if (ehRascunho(id)) return rascunhos.salvarPosicao(id, perguntaId);
      return enfileirar(`${id}|posicao`, () => gravarPrefs(id, { posicao: perguntaId }));
    },

    async salvarAdaptacao(id, estado) {
      if (ehRascunho(id)) return rascunhos.salvarAdaptacao(id, estado);
      return enfileirar(`${id}|adaptacao`, () => gravarPrefs(id, { adaptacao: { ...estado } }));
    },

    async apagar(id) {
      if (ehRascunho(id)) return rascunhos.apagar(id);
      // O perfil em si não se apaga pelo app (sem grant de delete); some só o que a pessoa respondeu.
      const uid = await usuarioId();
      exigir(await sb.from('respostas').delete().eq('perfil_id', id).eq('autor_id', uid));
      for (const k of [...linhas.keys()]) if (k.startsWith(`${id}|`)) linhas.delete(k);
      contextos.delete(id);
    },

    async concluirAbertura(id) {
      if (!ehRascunho(id)) return id;
      const rascunho = await rascunhos.carregar(id);
      if (!rascunho) throw new Error('Não encontramos as respostas desta abertura neste aparelho.');
      const dados = dadosDoPerfil(rascunho.respostas);
      const uid = await usuarioId();

      // Se algum passo abaixo falhar, tentar de novo reaproveita o perfil já criado.
      let perfilId = lerPromovido(id);
      if (!perfilId) {
        perfilId = exigir(
          await sb.rpc('criar_perfil', {
            nome_exibicao: dados.nome_exibicao,
            faixa_etaria: dados.faixa_etaria,
            modo: dados.modo,
            autorizacao_meio: dados.autorizacao_meio,
            consentimento_em: dados.consentimento_em,
            relacao: dados.relacao,
          }),
        ) as string;
        lembrarPromovido(id, perfilId);
      }

      exigir(await sb.from('respostas').delete().eq('perfil_id', perfilId).eq('autor_id', uid));
      const linhasNovas = Object.entries(rascunho.respostas).flatMap(([perguntaId, r]) =>
        r
          ? [
              {
                perfil_id: perfilId,
                pergunta_id: perguntaId,
                secao_id: secaoDe(perguntaId),
                valores: valoresParaBanco(r),
                texto_outro: r.texto_outro ?? null,
                origem: dados.origem,
                ajudante_relacao: dados.ajudante_relacao,
                autor_id: uid,
              },
            ]
          : [],
      );
      if (linhasNovas.length > 0) exigir(await sb.from('respostas').insert(linhasNovas));
      await gravarPreferencias(perfilId, { condicoes: dados.condicoes, prefs: {} });
      if (dados.mostrar_condicao) {
        await definirMostrarCondicao(perfilId, true, dados.modo);
      }

      await rascunhos.apagar(id);
      esquecerPromovido(id);
      return perfilId;
    },
  };
}
