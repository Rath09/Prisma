import { secaoAtiva } from './fluxo';
import { ID_CONDICAO, VALOR_PREFIRO_NAO_DIZER } from './presets';
import { avaliarShowIf, temRespostaDeVerdade } from './showIf';
import { aplicarNome, rotuloDaOpcao } from './textos';
import {
  VALOR_NAO_SEI,
  VALOR_OUTRO,
  VALOR_PULOU,
  type Origem,
  type PapelVisualizacao,
  type Pergunta,
  type Questionario,
  type RespostaSalva,
  type Respostas,
} from './tipos';

// Montagem do perfil (docs/arquitetura.md §4.4). Funções puras: recebem o questionário e as respostas
// salvas (uma linha por autoria) e devolvem o perfil agrupado por seção, pronto para a tela desenhar.
//
// Regras de produto que moram aqui:
//  - Regra 3: toda resposta leva o selo da origem; respostas de origens diferentes NUNCA se mesclam
//    (ficam lado a lado, mesmo quando iguais); acréscimo da família não apaga a resposta da pessoa.
//  - Regra 4: a condição (A09) só entra no perfil se a pessoa escolheu "mostrar" em A10.

export const ID_NOME = 'A03_nome';
export const ID_RELACAO = 'A02_relacao_ajudante';
export const ID_MOSTRAR_CONDICAO = 'A10_mostrar_condicao';
export const VALOR_MOSTRAR_CONDICAO = 'mostrar';

/** Seção de saída da condição (A09). Só existe no perfil quando `mostrarCondicao` é verdadeiro. */
export const ID_SECAO_CONDICAO = 'condicao';

/**
 * Textos de apoio que o JSON ainda não tem. PENDENTE para o Redator UX: um `perfil_titulo` em A09
 * (e a seção "condicao") no JSON substitui estas duas constantes.
 */
export const TITULO_SECAO_CONDICAO = 'O que escolhi contar sobre mim';
export const TITULO_ITEM_CONDICAO_PADRAO = 'Minha condição';

export const TEXTO_NAO_SEI = 'Não sei';
export const PREFIXO_OUTRO = 'Outro';

/** Seções que nunca viram seção do perfil (a pergunta só entra se tiver `perfil_titulo`). */
const SECOES_DE_BASTIDOR = new Set(['automatico', 'abertura']);

// ---------------------------------------------------------------- tipos de saída

export interface EntradaPerfil {
  origem: Origem;
  /** Valor de A02 (ex.: `mae_pai`) ou `null`. */
  relacao: string | null;
  /** Texto da relação para exibir, em minúscula (ex.: "mãe ou pai"), ou `null`. */
  relacao_rotulo: string | null;
  /** Selo visível: "" (a pessoa sozinha) | "Com apoio de [relação]" | "A família diz ([relação])". */
  selo: string;
  /** Nome do grupo para leitor de tela: "Resposta de [nome]" (pessoa) ou o selo da família. */
  nome_grupo: string;
  valores: string[];
  /** Texto de cada valor, já na voz certa (`rotulo` ou `rotulo_familia` pela origem). */
  rotulos: string[];
  texto_outro: string | null;
  nao_sei: boolean;
  e_acrescimo: boolean;
  criado_em: string;
}

export interface ItemPerfil {
  pergunta_id: string;
  titulo: string;
  sensivel: boolean;
  visibilidade_padrao: PapelVisualizacao[];
  /** Pessoa primeiro, depois a família; mais antigas antes. Nunca mescladas. */
  entradas: EntradaPerfil[];
}

export interface SecaoPerfil {
  id: string;
  titulo: string;
  itens: ItemPerfil[];
}

export interface PerfilMontado {
  nome: string | null;
  /** A condição entrou no perfil? (regra 4) */
  condicao_no_perfil: boolean;
  secoes: SecaoPerfil[];
}

// ---------------------------------------------------------------- selos e relação

/**
 * Selo visível da regra 3 (decisão do Fundador, 01/12). `relacaoRotulo` é o texto da relação
 * (ex.: "mãe ou pai"), se houver. A pessoa sozinha (`eu`) não tem selo: devolve texto vazio, e a
 * origem continua guardada e honesta em `EntradaPerfil.origem`.
 */
export function seloDaOrigem(origem: Origem, relacaoRotulo: string | null): string {
  switch (origem) {
    case 'eu':
      return '';
    case 'eu_com_ajuda':
      return relacaoRotulo ? `Com apoio de ${relacaoRotulo}` : 'Com apoio';
    case 'familia':
      return relacaoRotulo ? `A família diz (${relacaoRotulo})` : 'A família diz';
  }
}

/**
 * Nome acessível do grupo de respostas (texto só para leitor de tela). O grupo da pessoa ganha
 * "Resposta de [nome]" (mais o selo, quando há), para distinguir do grupo da família, que usa o
 * próprio selo.
 */
export function nomeDoGrupo(origem: Origem, selo: string, nome: string | null): string {
  if (origem === 'familia') return selo;
  const base = nome ? `Resposta de ${nome}` : 'Resposta da pessoa';
  return selo ? `${base}. ${selo}` : base;
}

function minusculaInicial(texto: string): string {
  return texto === '' ? texto : texto.charAt(0).toLocaleLowerCase('pt-BR') + texto.slice(1);
}

function rotuloDaRelacao(q: Questionario, valor: string | null): string | null {
  if (!valor) return null;
  const opcao = q.perguntas.find((p) => p.id === ID_RELACAO)?.opcoes.find((o) => o.valor === valor);
  return minusculaInicial(opcao?.rotulo ?? valor);
}

// ---------------------------------------------------------------- respostas atuais

function instante(iso: string): number {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
}

/** Posição na fila de exibição: pessoa, depois família, depois acréscimos. */
function prioridade(r: RespostaSalva): number {
  if (r.e_acrescimo) return 2;
  return r.origem === 'familia' ? 1 : 0;
}

function porPrioridadeEData(a: RespostaSalva, b: RespostaSalva): number {
  return prioridade(a) - prioridade(b) || instante(a.criado_em) - instante(b.criado_em);
}

/**
 * Uma linha por (pergunta, origem, acréscimo, relação): se a mesma autoria respondeu de novo, vale a
 * mais recente (empate: a que vem depois na lista). Linhas de autorias diferentes ficam todas.
 */
function semRepeticao(salvas: RespostaSalva[]): RespostaSalva[] {
  const vencedoras = new Map<string, RespostaSalva>();
  for (const r of salvas) {
    const chave = [r.pergunta_id, r.origem, r.e_acrescimo ? 1 : 0, r.ajudante_relacao ?? ''].join(
      '|',
    );
    const atual = vencedoras.get(chave);
    if (!atual || instante(r.criado_em) >= instante(atual.criado_em)) vencedoras.set(chave, r);
  }
  return [...vencedoras.values()];
}

/**
 * Respostas "oficiais" por pergunta, para avaliar showIf e seções: a da pessoa (mais antiga primeiro
 * na fila, mais recente por autoria) e, só se ela não respondeu, a da família.
 */
export function respostasAtuais(salvas: RespostaSalva[]): Respostas {
  const atuais: Respostas = {};
  const ordenadas = semRepeticao(salvas).sort(porPrioridadeEData);
  for (const r of ordenadas) {
    if (!atuais[r.pergunta_id]) {
      atuais[r.pergunta_id] = {
        valores: r.valores,
        texto_outro: r.texto_outro ?? null,
        nao_sei: r.nao_sei,
        pulou: r.pulou,
      };
    }
  }
  return atuais;
}

/** Regra 4: A10 = `mostrar`. Sem resposta, "Não sei" ou "Pular" = não mostrar (padrão `so_adaptar`). */
export function mostrarCondicao(respostas: Respostas): boolean {
  const r = respostas[ID_MOSTRAR_CONDICAO];
  return temRespostaDeVerdade(r) && r?.valores[0] === VALOR_MOSTRAR_CONDICAO;
}

// ---------------------------------------------------------------- montagem

function textoLivre(r: RespostaSalva): string | null {
  const t = (r.texto_outro ?? '').trim();
  return t === '' ? null : t;
}

function rotulosDe(pergunta: Pergunta, r: RespostaSalva, nome: string | null): string[] {
  const rotulos: string[] = [];
  const texto = textoLivre(r);
  for (const valor of r.valores) {
    if (valor === VALOR_NAO_SEI || valor === VALOR_PULOU || valor === VALOR_OUTRO) continue;
    // Valor que não existe mais no questionário não tem como ser rotulado: fica de fora.
    const opcao = pergunta.opcoes.find((o) => o.valor === valor);
    if (opcao) rotulos.push(rotuloDaOpcao(opcao, { origem: r.origem, nome }));
  }
  if (texto !== null) {
    rotulos.push(pergunta.tipo === 'texto_curto' ? texto : `${PREFIXO_OUTRO}: "${texto}"`);
  }
  if (r.nao_sei && rotulos.length === 0) rotulos.push(TEXTO_NAO_SEI);
  return rotulos;
}

function paraEntrada(
  q: Questionario,
  pergunta: Pergunta,
  r: RespostaSalva,
  relacaoPadrao: string | null,
  nome: string | null,
): EntradaPerfil | null {
  const rotulos = rotulosDe(pergunta, r, nome);
  if (rotulos.length === 0) return null; // só "Pular", ou valor desconhecido: nada a mostrar
  const relacao = r.origem === 'eu' ? null : (r.ajudante_relacao ?? relacaoPadrao);
  const relacao_rotulo = rotuloDaRelacao(q, relacao);
  const selo = seloDaOrigem(r.origem, relacao_rotulo);
  return {
    origem: r.origem,
    relacao,
    relacao_rotulo,
    selo,
    nome_grupo: nomeDoGrupo(r.origem, selo, nome),
    valores: r.valores.filter((v) => v !== VALOR_NAO_SEI && v !== VALOR_PULOU),
    rotulos,
    texto_outro: textoLivre(r),
    nao_sei: r.nao_sei === true,
    e_acrescimo: r.e_acrescimo === true,
    criado_em: r.criado_em,
  };
}

/** Perguntas que só controlam seções (ex.: A07, A08, X00): nunca viram item do perfil. */
function idsControladores(q: Questionario): Set<string> {
  const ids = new Set<string>();
  for (const s of q.secoes) {
    const campo = s.ligada_por?.split('=')[0];
    if (campo) ids.add(campo);
  }
  return ids;
}

/** Seção de saída da pergunta, ou `null` se ela não entra no perfil. */
function secaoDeSaida(q: Questionario, p: Pergunta, condicaoVisivel: boolean): string | null {
  if (p.tipo === 'auto') return null;
  if (p.id === ID_CONDICAO) return condicaoVisivel ? ID_SECAO_CONDICAO : null;
  if (!SECOES_DE_BASTIDOR.has(p.secao)) return p.secao;
  // Pergunta de abertura só entra se tiver título de perfil (ex.: o nome): vai para o núcleo.
  if (!p.perfil_titulo) return null;
  return q.secoes.some((s) => s.id === 'nucleo') ? 'nucleo' : p.secao;
}

function tituloDoItem(p: Pergunta, nome: string | null): string {
  if (p.perfil_titulo) return aplicarNome(p.perfil_titulo, nome);
  if (p.id === ID_CONDICAO) return TITULO_ITEM_CONDICAO_PADRAO;
  return aplicarNome(p.texto_eu, nome);
}

/** Monta o perfil: seções na ordem do questionário, perguntas na ordem do questionário. */
export function montarPerfil(q: Questionario, salvas: RespostaSalva[]): PerfilMontado {
  const atuais = respostasAtuais(salvas);
  const condicaoVisivel = mostrarCondicao(atuais);
  const nome = (atuais[ID_NOME]?.texto_outro ?? '').trim() || null;
  const relacaoPadrao = atuais[ID_RELACAO]?.valores[0] ?? null;
  const controladores = idsControladores(q);
  const ativas = new Set(q.secoes.filter((s) => secaoAtiva(s, atuais)).map((s) => s.id));
  const unicas = semRepeticao(salvas);

  const itensPorSecao = new Map<string, ItemPerfil[]>();
  for (const p of q.perguntas) {
    if (controladores.has(p.id)) continue;
    const secao = secaoDeSaida(q, p, condicaoVisivel);
    if (secao === null) continue;
    if (secao !== ID_SECAO_CONDICAO && !SECOES_DE_BASTIDOR.has(p.secao) && !ativas.has(p.secao))
      continue;
    if (!avaliarShowIf(p.showIf, atuais)) continue; // resposta velha de um caminho que não vale mais

    const entradas = unicas
      .filter((r) => r.pergunta_id === p.id)
      .sort(porPrioridadeEData)
      .map((r) => paraEntrada(q, p, r, relacaoPadrao, nome))
      .filter((e): e is EntradaPerfil => e !== null)
      .filter((e) => p.id !== ID_CONDICAO || semPrefiroNaoDizer(e));
    if (entradas.length === 0) continue;

    const item: ItemPerfil = {
      pergunta_id: p.id,
      titulo: tituloDoItem(p, nome),
      sensivel: p.sensivel === true,
      visibilidade_padrao: p.visibilidade_padrao ?? [],
      entradas,
    };
    itensPorSecao.set(secao, [...(itensPorSecao.get(secao) ?? []), item]);
  }

  const ordem = [
    ...q.secoes.map((s) => ({ id: s.id, titulo: s.titulo })),
    { id: ID_SECAO_CONDICAO, titulo: TITULO_SECAO_CONDICAO },
  ];
  const secoes: SecaoPerfil[] = [];
  for (const s of ordem) {
    const itens = itensPorSecao.get(s.id);
    if (itens && itens.length > 0) secoes.push({ id: s.id, titulo: s.titulo, itens });
  }
  return { nome, condicao_no_perfil: secoes.some((s) => s.id === ID_SECAO_CONDICAO), secoes };
}

function semPrefiroNaoDizer(e: EntradaPerfil): boolean {
  return e.valores.some((v) => v !== VALOR_PREFIRO_NAO_DIZER) || e.texto_outro !== null;
}
