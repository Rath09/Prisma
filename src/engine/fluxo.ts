import { avaliarCondicao, avaliarShowIf } from './showIf';
import type { FaixaEtaria, Opcao, Pergunta, Questionario, Respostas, Secao } from './tipos';

/** O que o fluxo precisa saber: as respostas e, se já souber, a faixa etária. */
export interface ContextoFluxo {
  respostas: Respostas;
  /** Se faltar, a faixa vem da resposta de A04_faixa; sem nenhuma das duas, não filtra por faixa. */
  faixa?: FaixaEtaria | null;
}

const ID_FAIXA = 'A04_faixa';
const FAIXAS: FaixaEtaria[] = ['crianca', 'adolescente', 'adulto'];

/** Faixa etária em uso: a do contexto ou a respondida em A04_faixa (ou `null` se ainda desconhecida). */
export function faixaDoContexto(ctx: ContextoFluxo): FaixaEtaria | null {
  if (ctx.faixa) return ctx.faixa;
  const valor = ctx.respostas[ID_FAIXA]?.valores[0];
  return FAIXAS.find((f) => f === valor) ?? null;
}

/**
 * A seção está ativa? Sem `ligada_por` está sempre ativa (abertura, núcleo).
 * `ligada_por` tem o formato "id_da_pergunta=valor": ativa quando a resposta inclui o valor.
 */
export function secaoAtiva(secao: Secao, respostas: Respostas): boolean {
  if (!secao.ligada_por) return true;
  const [campo, valor] = secao.ligada_por.split('=');
  if (!campo || valor === undefined) return false;
  return avaliarCondicao({ campo, op: 'inclui', valor }, respostas);
}

/**
 * A pergunta que liga a própria seção (ex.: X00 "Quer colocar informações de saúde?" na seção
 * "Saúde (opcional)", que só abre com X00 = sim)? Ela precisa aparecer antes da resposta que
 * liga a seção; senão ninguém chegaria a ela.
 */
export function ehPortaDaSecao(questionario: Questionario, pergunta: Pergunta): boolean {
  const secao = questionario.secoes.find((s) => s.id === pergunta.secao);
  return secao?.ligada_por?.split('=')[0] === pergunta.id;
}

/**
 * Perguntas que a pessoa vê agora, na ordem do JSON: seção ativa, faixa etária, showIf.
 * Perguntas `auto` (derivadas) nunca aparecem. Um aprofundamento só aparece se a pergunta
 * de que ele parte também aparece. A pergunta-porta de uma seção (X00) aparece sempre.
 */
export function perguntasVisiveis(questionario: Questionario, ctx: ContextoFluxo): Pergunta[] {
  const faixa = faixaDoContexto(ctx);
  const secoesAtivas = new Set(
    questionario.secoes.filter((s) => secaoAtiva(s, ctx.respostas)).map((s) => s.id),
  );
  const visiveis: Pergunta[] = [];
  const idsVisiveis = new Set<string>();

  for (const p of questionario.perguntas) {
    if (p.tipo === 'auto') continue;
    if (!secoesAtivas.has(p.secao) && !ehPortaDaSecao(questionario, p)) continue;
    if (faixa && !p.faixa_etaria.includes(faixa)) continue;
    if (p.aprofundamento_de && !idsVisiveis.has(p.aprofundamento_de)) continue;
    if (!avaliarShowIf(p.showIf, ctx.respostas)) continue;
    visiveis.push(p);
    idsVisiveis.add(p.id);
  }
  return visiveis;
}

/** Opções que aparecem para esta pessoa (uma opção pode ter showIf próprio, ex.: "trabalho" some para criança). */
export function opcoesVisiveis(pergunta: Pergunta, ctx: ContextoFluxo): Opcao[] {
  return pergunta.opcoes.filter((o) => avaliarShowIf(o.showIf, ctx.respostas));
}

export function primeiraPergunta(questionario: Questionario, ctx: ContextoFluxo): Pergunta | null {
  return perguntasVisiveis(questionario, ctx)[0] ?? null;
}

/**
 * Próxima pergunta visível depois de `idAtual`. A busca parte da posição da pergunta atual no
 * JSON (não na lista de visíveis), então funciona mesmo que a resposta recém-dada a tenha
 * escondido. `null` = fim do questionário (ou id desconhecido).
 */
export function proximaPergunta(
  questionario: Questionario,
  idAtual: string,
  ctx: ContextoFluxo,
): Pergunta | null {
  const indice = questionario.perguntas.findIndex((p) => p.id === idAtual);
  if (indice < 0) return null;
  const visiveis = new Set(perguntasVisiveis(questionario, ctx).map((p) => p.id));
  for (const p of questionario.perguntas.slice(indice + 1)) {
    if (visiveis.has(p.id)) return p;
  }
  return null;
}

/** Pergunta visível antes de `idAtual` (voltar). `null` = já está na primeira. */
export function perguntaAnterior(
  questionario: Questionario,
  idAtual: string,
  ctx: ContextoFluxo,
): Pergunta | null {
  const indice = questionario.perguntas.findIndex((p) => p.id === idAtual);
  if (indice < 0) return null;
  const visiveis = new Set(perguntasVisiveis(questionario, ctx).map((p) => p.id));
  for (let i = indice - 1; i >= 0; i--) {
    const p = questionario.perguntas[i];
    if (p && visiveis.has(p.id)) return p;
  }
  return null;
}

/** "Pergunta X de N". `posicao` é `null` quando a pergunta atual não conta (abertura, aprofundamento). */
export interface Contador {
  posicao: number | null;
  total: number;
}

/**
 * Contador "Pergunta X de N": N = perguntas visíveis com `conta_no_contador`;
 * X = a posição da atual entre elas. Abertura e aprofundamentos não contam
 * (no JSON têm `conta_no_contador: false`), então nem entram no N nem recebem X.
 */
export function contador(
  questionario: Questionario,
  idAtual: string,
  ctx: ContextoFluxo,
): Contador {
  const contam = new Set(
    perguntasVisiveis(questionario, ctx)
      .filter((p) => p.conta_no_contador === true)
      .map((p) => p.id),
  );
  const atual = questionario.perguntas.find((p) => p.id === idAtual);
  if (!atual || atual.conta_no_contador !== true) return { posicao: null, total: contam.size };

  let posicao = 0;
  for (const p of questionario.perguntas) {
    if (contam.has(p.id) || p.id === idAtual) posicao++;
    if (p.id === idAtual) break;
  }
  return { posicao, total: contam.size };
}

export function ehAprofundamento(pergunta: Pergunta): boolean {
  return Boolean(pergunta.aprofundamento_de);
}

/** Texto do aviso antes de um aprofundamento ("Mais 1 pergunta sobre isso"), vindo do JSON; `null` se não for um. */
export function avisoAprofundamento(pergunta: Pergunta): string | null {
  return ehAprofundamento(pergunta) ? (pergunta.aviso_antes ?? null) : null;
}

/** Aprofundamentos visíveis que partem de uma pergunta (para anunciar quantos vêm a seguir). */
export function aprofundamentosVisiveisDe(
  questionario: Questionario,
  idPergunta: string,
  ctx: ContextoFluxo,
): Pergunta[] {
  return perguntasVisiveis(questionario, ctx).filter((p) => p.aprofundamento_de === idPergunta);
}

/** Tudo que uma tela precisa saber sobre a pergunta atual. */
export interface InfoTela {
  pergunta: Pergunta;
  contador: Contador;
  aviso: string | null;
  anterior: Pergunta | null;
  proxima: Pergunta | null;
}

export function infoDaTela(
  questionario: Questionario,
  idAtual: string,
  ctx: ContextoFluxo,
): InfoTela | null {
  const pergunta = questionario.perguntas.find((p) => p.id === idAtual);
  if (!pergunta) return null;
  return {
    pergunta,
    contador: contador(questionario, idAtual, ctx),
    aviso: avisoAprofundamento(pergunta),
    anterior: perguntaAnterior(questionario, idAtual, ctx),
    proxima: proximaPergunta(questionario, idAtual, ctx),
  };
}
