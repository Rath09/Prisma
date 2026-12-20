import {
  faixaDoContexto,
  opcoesVisiveis,
  perguntaAnterior,
  perguntasVisiveis,
  proximaPergunta,
} from '../../engine/fluxo';
import { ID_COMO_PREFERE, ID_CONDICAO, ID_RITMO, ID_TEXTO } from '../../engine/presets';
import {
  apoioDaPergunta,
  rotuloDaOpcao,
  textoDaPergunta,
  type OpcoesTexto,
} from '../../engine/textos';
import type {
  Origem,
  Pergunta,
  Prefs,
  Questionario,
  Resposta,
  Respostas,
} from '../../engine/tipos';
import type { OpcaoUi } from '../../ui';

// Regras de exibição do wizard: em que etapa a pergunta mora, que texto mostrar, o que vem
// pré-marcado. O fluxo (próxima, anterior, contador) é do motor; aqui só o recorte por etapa.

export type Etapa = 'abertura' | 'questionario';

const ID_QUEM_RESPONDE = 'A01_quem_responde';
const ID_NOME = 'A03_nome';
export const ID_CONSENTIMENTO = 'A05_consentimento';
export const ID_MEIO_AUTORIZACAO = 'A06a_meio_autorizacao';
export const VALOR_SEM_CONSENTIMENTO = 'nao_agora';
export const SECAO_CRISE = 'crise';

export function etapaDa(pergunta: Pergunta): Etapa {
  return pergunta.secao === 'abertura' ? 'abertura' : 'questionario';
}

export function perguntasDaEtapa(q: Questionario, etapa: Etapa, respostas: Respostas): Pergunta[] {
  return perguntasVisiveis(q, { respostas }).filter((p) => etapaDa(p) === etapa);
}

/**
 * Pergunta em que o wizard abre: a salva, se ainda visível nesta etapa; senão a primeira.
 * Na abertura, se alguma pergunta visível ANTES da salva nunca foi respondida (nem "Não sei" nem
 * "Pular"), abre nela: é o rascunho feito na ordem antiga (D19 passou A11–A13 para o começo), que
 * assim não pula a comunicação. Nenhuma resposta é apagada.
 */
export function perguntaInicial(
  q: Questionario,
  etapa: Etapa,
  respostas: Respostas,
  salva: string | null,
): Pergunta | null {
  const lista = perguntasDaEtapa(q, etapa, respostas);
  const i = lista.findIndex((p) => p.id === salva);
  if (i < 0) return lista[0] ?? null;
  if (etapa === 'abertura') {
    const faltando = lista.slice(0, i).find((p) => respostas[p.id] === undefined);
    if (faltando) return faltando;
  }
  return lista[i] ?? null;
}

/** Próxima pergunta dentro da etapa; `null` = a etapa acabou. */
export function proximaNaEtapa(
  q: Questionario,
  etapa: Etapa,
  idAtual: string,
  respostas: Respostas,
) {
  const p = proximaPergunta(q, idAtual, { respostas });
  return p && etapaDa(p) === etapa ? p : null;
}

/** Pergunta anterior dentro da etapa; `null` = esta é a primeira. */
export function anteriorNaEtapa(
  q: Questionario,
  etapa: Etapa,
  idAtual: string,
  respostas: Respostas,
) {
  const p = perguntaAnterior(q, idAtual, { respostas });
  return p && etapaDa(p) === etapa ? p : null;
}

/** O preset entra depois de A09: a pessoa está numa pergunta que vem depois dela no JSON. */
export function passouDeA09(q: Questionario, idAtual: string | null): boolean {
  if (idAtual === null) return true;
  const atual = q.perguntas.findIndex((p) => p.id === idAtual);
  const a09 = q.perguntas.findIndex((p) => p.id === ID_CONDICAO);
  return a09 >= 0 && atual > a09;
}

/**
 * O preset já vale ao abrir o wizard? Sim se a pessoa está depois de A09, ou se A09 já foi
 * respondida e ela está em outra pergunta (rascunho antigo, em que A11–A13 vinham depois de A09).
 */
export function presetLiberadoAoAbrir(
  q: Questionario,
  idAtual: string | null,
  respostas: Respostas,
): boolean {
  if (passouDeA09(q, idAtual)) return true;
  return idAtual !== ID_CONDICAO && respostas[ID_CONDICAO] !== undefined;
}

/** Quem está respondendo (A01). Sem resposta ou "Não sei": fala com a própria pessoa. */
export function origemDe(respostas: Respostas): Origem {
  const v = respostas[ID_QUEM_RESPONDE]?.valores[0];
  return v === 'eu_com_ajuda' || v === 'familia' ? v : 'eu';
}

export function opcoesTexto(respostas: Respostas, prefs: Prefs): OpcoesTexto {
  return {
    origem: origemDe(respostas),
    faixa: faixaDoContexto({ respostas }),
    textoCurto: prefs.textoCurto,
    nome: respostas[ID_NOME]?.texto_outro ?? null,
  };
}

/**
 * Título e apoio da tela. A05 (consentimento de criança) sempre fala com o responsável: o título é
 * o texto da família e, se quem segura o aparelho é a criança, o texto dela vira o apoio
 * ("Chame um adulto responsável para esta parte.").
 */
export function textosDaTela(
  pergunta: Pergunta,
  ot: OpcoesTexto,
): { titulo: string; apoio: string | null } {
  if (pergunta.id === ID_CONSENTIMENTO) {
    const titulo = textoDaPergunta(pergunta, { ...ot, origem: 'familia', textoCurto: false }).texto;
    const apoio = ot.origem === 'familia' ? null : pergunta.texto_eu.trim() || null;
    return { titulo, apoio };
  }
  return { titulo: textoDaPergunta(pergunta, ot).texto, apoio: apoioDaPergunta(pergunta, ot) };
}

/**
 * Caminho do pictograma no projeto: /pictogramas/<busca sem acento, com hífen>.png. PROPOSTA de
 * convenção para a sprint que baixar os ARASAAC; enquanto a imagem não existe, a Opcao esconde a figura.
 */
export function caminhoPictograma(busca: string): string {
  const nome = busca
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `/pictogramas/${nome}.png`;
}

export function opcoesDaTela(pergunta: Pergunta, respostas: Respostas, ot: OpcoesTexto): OpcaoUi[] {
  return opcoesVisiveis(pergunta, { respostas }).map((o) => ({
    valor: o.valor,
    rotulo: rotuloDaOpcao(o, ot),
    pictograma: o.pictograma ? caminhoPictograma(o.pictograma.busca_arasaac_pt) : undefined,
    exclusiva: o.exclusiva,
  }));
}

/**
 * Valor que aparece marcado quando a pessoa ainda não respondeu: A11–A13 mostram o que o preset
 * escolheu (a pessoa pode trocar) e perguntas com `valor_padrao` (A10) mostram o padrão.
 * Sem preset (`presetLiberado` falso, o caso de A11–A13 desde D19) elas vêm sem marca: "Continuar"
 * sem tocar em nada não vira "Ler" sem a pessoa ter escolhido (para sair sem escolher há Não sei e Pular).
 */
export function valorPreMarcado(
  pergunta: Pergunta,
  prefs: Prefs,
  presetLiberado = true,
): string | null {
  const ehPreferencia =
    pergunta.id === ID_COMO_PREFERE || pergunta.id === ID_TEXTO || pergunta.id === ID_RITMO;
  if (ehPreferencia && !presetLiberado) return null;
  if (pergunta.id === ID_COMO_PREFERE) return prefs.modoLeitura;
  if (pergunta.id === ID_TEXTO) return prefs.textoCurto ? 'curto' : 'completo';
  if (pergunta.id === ID_RITMO) return prefs.pausaACada === null ? 'tudo_bem' : 'com_pausas';
  return pergunta.valor_padrao ?? null;
}

/** Resposta que a tela mostra: a gravada ou, se não houver, a pré-marcada (ainda não gravada). */
export function respostaNaTela(
  pergunta: Pergunta,
  gravada: Resposta | undefined,
  prefs: Prefs,
  presetLiberado = true,
): Resposta {
  if (gravada && !gravada.nao_sei && !gravada.pulou) return gravada;
  const pre = gravada ? null : valorPreMarcado(pergunta, prefs, presetLiberado);
  return { valores: pre ? [pre] : [] };
}

export function temConteudo(r: Resposta): boolean {
  return r.valores.length > 0 || (r.texto_outro ?? '').trim() !== '';
}
