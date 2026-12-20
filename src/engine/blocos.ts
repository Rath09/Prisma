import { perguntasVisiveis, type Contador } from './fluxo';
import type { Pergunta, Questionario, Respostas } from './tipos';

// Blocos do questionário (D28, S40): o "essencial" (núcleo curto) vem primeiro e o perfil já fica
// pronto; o resto é opcional, em blocos que a pessoa abre quando quiser. Funções puras, sem React.
//
// De onde vem o bloco de cada pergunta:
//  - `bloco` no JSON (só o núcleo: "essencial" ou "mais_sobre_mim");
//  - um aprofundamento herda o bloco da pergunta de que parte;
//  - as demais usam o id da seção (escola, trabalho, ..., opcional_sensivel).
// A abertura e as perguntas automáticas não são de nenhum bloco.

export const BLOCO_ESSENCIAL = 'essencial';
export const BLOCO_MAIS_SOBRE_MIM = 'mais_sobre_mim';
const SECAO_NUCLEO = 'nucleo';
const SECOES_SEM_BLOCO = new Set(['abertura', 'automatico']);

/** Segundos assumidos para a pergunta que não traz `tempo_estimado_seg` no JSON. */
export const SEGUNDOS_PADRAO_PERGUNTA = 30;

export type EstadoBloco = 'novo' | 'em_andamento' | 'feito';

export interface InfoBloco {
  id: string;
  essencial: boolean;
  /** Título da seção do JSON (módulos); `null` nos blocos do núcleo, cujo nome vem da interface. */
  tituloSecao: string | null;
  /** Perguntas do bloco (sem contar aprofundamentos). Antes da resposta que abre uma seção (X00), conta a seção toda. */
  total: number;
  respondidas: number;
  estado: EstadoBloco;
  /** Minutos para arredondar na tela ("uns 2 minutos"); no mínimo 1. */
  minutos: number;
}

export interface Blocos {
  essencial: InfoBloco;
  /** Na ordem da tela: "Mais sobre mim", depois os módulos na ordem do JSON. Só os que têm perguntas para esta pessoa. */
  opcionais: InfoBloco[];
}

/** Bloco da pergunta; `null` para a abertura e as perguntas automáticas. */
export function blocoDaPergunta(q: Questionario, p: Pergunta): string | null {
  if (p.tipo === 'auto' || SECOES_SEM_BLOCO.has(p.secao)) return null;
  if (p.bloco) return p.bloco;
  if (p.aprofundamento_de) {
    const mae = q.perguntas.find((x) => x.id === p.aprofundamento_de);
    if (mae) return blocoDaPergunta(q, mae);
  }
  return p.secao === SECAO_NUCLEO ? BLOCO_ESSENCIAL : p.secao;
}

/** Soma o `tempo_estimado_seg` de cada pergunta (30 s para a que não tem o campo). */
export function segundosEstimados(perguntas: Pergunta[]): number {
  return perguntas.reduce(
    (soma, p) => soma + (p.tempo_estimado_seg ?? SEGUNDOS_PADRAO_PERGUNTA),
    0,
  );
}

/** Segundos em minutos arredondados para cima, no mínimo 1: 125 s = 3 min. */
export function minutosEstimados(segundos: number): number {
  return Math.max(1, Math.ceil(segundos / 60));
}

const foiRespondida = (respostas: Respostas, id: string) => respostas[id] !== undefined;

/**
 * Respostas para CONTAR (não para navegar): a pergunta que abre uma seção (X00) ainda sem resposta
 * conta como "sim", para o bloco mostrar quantas perguntas tem se a pessoa quiser responder.
 */
function respostasParaContar(q: Questionario, respostas: Respostas): Respostas {
  const saida = { ...respostas };
  for (const s of q.secoes) {
    const [campo, valor] = s.ligada_por?.split('=') ?? [];
    if (!campo || !valor || saida[campo] !== undefined) continue;
    if (q.perguntas.some((p) => p.id === campo && p.secao === s.id)) {
      saida[campo] = { valores: [valor] };
    }
  }
  return saida;
}

/** Perguntas do bloco que a pessoa vê agora, na ordem do JSON (aprofundamentos incluídos). */
export function perguntasDoBloco(
  q: Questionario,
  blocoId: string,
  respostas: Respostas,
): Pergunta[] {
  return perguntasVisiveis(q, { respostas }).filter((p) => blocoDaPergunta(q, p) === blocoId);
}

function principais(q: Questionario, blocoId: string, respostas: Respostas): Pergunta[] {
  return perguntasDoBloco(q, blocoId, respostas).filter((p) => !p.aprofundamento_de);
}

function infoDoBloco(q: Questionario, blocoId: string, respostas: Respostas): InfoBloco {
  const contar = principais(q, blocoId, respostasParaContar(q, respostas));
  const visiveis = perguntasDoBloco(q, blocoId, respostas);
  const feitas = visiveis.filter((p) => foiRespondida(respostas, p.id));
  const estado: EstadoBloco =
    visiveis.length > 0 && feitas.length === visiveis.length
      ? 'feito'
      : feitas.length > 0
        ? 'em_andamento'
        : 'novo';
  return {
    id: blocoId,
    essencial: blocoId === BLOCO_ESSENCIAL,
    tituloSecao: q.secoes.find((s) => s.id === blocoId)?.titulo ?? null,
    total: contar.length,
    respondidas: contar.filter((p) => foiRespondida(respostas, p.id)).length,
    estado,
    minutos: minutosEstimados(segundosEstimados(contar)),
  };
}

/** O essencial e os blocos opcionais desta pessoa, com estado e estimativa de cada um. */
export function blocosDoQuestionario(q: Questionario, respostas: Respostas): Blocos {
  const idsOpcionais = [
    BLOCO_MAIS_SOBRE_MIM,
    ...q.secoes.map((s) => s.id).filter((id) => id !== SECAO_NUCLEO && !SECOES_SEM_BLOCO.has(id)),
  ];
  return {
    essencial: infoDoBloco(q, BLOCO_ESSENCIAL, respostas),
    opcionais: idsOpcionais.map((id) => infoDoBloco(q, id, respostas)).filter((b) => b.total > 0),
  };
}

function indiceNoJson(q: Questionario, id: string): number {
  return q.perguntas.findIndex((p) => p.id === id);
}

/** Próxima pergunta do mesmo bloco depois de `idAtual`; `null` = o bloco acabou. */
export function proximaNoBloco(
  q: Questionario,
  blocoId: string,
  idAtual: string,
  respostas: Respostas,
): Pergunta | null {
  const i = indiceNoJson(q, idAtual);
  if (i < 0) return null;
  return perguntasDoBloco(q, blocoId, respostas).find((p) => indiceNoJson(q, p.id) > i) ?? null;
}

/** Pergunta anterior do mesmo bloco; `null` = esta é a primeira do bloco. */
export function anteriorNoBloco(
  q: Questionario,
  blocoId: string,
  idAtual: string,
  respostas: Respostas,
): Pergunta | null {
  const i = indiceNoJson(q, idAtual);
  if (i < 0) return null;
  const antes = perguntasDoBloco(q, blocoId, respostas).filter((p) => indiceNoJson(q, p.id) < i);
  return antes[antes.length - 1] ?? null;
}

/** "Trabalho: 2 de 4": só conta o bloco atual. `posicao` é `null` num aprofundamento. */
export function contadorDoBloco(
  q: Questionario,
  blocoId: string,
  idAtual: string,
  respostas: Respostas,
): Contador {
  const lista = principais(q, blocoId, respostasParaContar(q, respostas));
  const i = lista.findIndex((p) => p.id === idAtual);
  return { posicao: i < 0 ? null : i + 1, total: lista.length };
}

/** Primeira pergunta do bloco ainda sem resposta; se todas têm, a primeira (para rever). */
export function primeiraDoBloco(
  q: Questionario,
  blocoId: string,
  respostas: Respostas,
): Pergunta | null {
  const lista = perguntasDoBloco(q, blocoId, respostas);
  return lista.find((p) => !foiRespondida(respostas, p.id)) ?? lista[0] ?? null;
}

export type Destino = { tipo: 'hub' } | { tipo: 'pergunta'; bloco: string; perguntaId: string };

/**
 * Onde o questionário abre (depois da abertura ou em "Continuar respondendo"):
 *  - essencial incompleto: na pergunta salva, se ela é do essencial; senão na primeira sem resposta
 *    (rascunho de antes da S40, parado num módulo ou em "Mais sobre mim", cai aqui sem perder nada);
 *  - essencial pronto: na pergunta salva, se a pessoa parou no meio de um bloco opcional; senão na tela
 *    "Seu perfil já está pronto".
 */
export function destinoAoAbrir(
  q: Questionario,
  respostas: Respostas,
  salva: string | null,
): Destino {
  const { essencial, opcionais } = blocosDoQuestionario(q, respostas);
  if (essencial.estado !== 'feito') {
    const lista = perguntasDoBloco(q, BLOCO_ESSENCIAL, respostas);
    const alvo =
      lista.find((p) => p.id === salva) ?? primeiraDoBloco(q, BLOCO_ESSENCIAL, respostas);
    return alvo
      ? { tipo: 'pergunta', bloco: BLOCO_ESSENCIAL, perguntaId: alvo.id }
      : { tipo: 'hub' };
  }
  const atual = salva ? q.perguntas.find((p) => p.id === salva) : undefined;
  const bloco = atual ? blocoDaPergunta(q, atual) : null;
  if (atual && bloco && opcionais.find((b) => b.id === bloco)?.estado === 'em_andamento') {
    if (perguntasDoBloco(q, bloco, respostas).some((p) => p.id === atual.id)) {
      return { tipo: 'pergunta', bloco, perguntaId: atual.id };
    }
  }
  return { tipo: 'hub' };
}
