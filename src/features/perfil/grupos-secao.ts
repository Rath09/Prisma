import type { EntradaPerfil, ItemPerfil, SecaoPerfil } from '../../engine/perfil';
import type { Origem } from '../../engine/tipos';

// Como a seção do perfil agrupa as respostas para mostrar a origem uma vez só (D26). Funções puras:
// nenhum texto novo aqui, só os selos que o motor (`montarPerfil`) já devolve. A regra 3 não muda:
// a resposta da família nunca se funde com a da pessoa nem a apaga; ela só ganha um grupo próprio,
// com o selo dela, quando o selo não é o que a seção já disse no topo.

/** Texto livre acima deste tamanho vira parágrafo; abaixo disso vira bolinha, como as opções. */
export const LIMITE_TEXTO_LIVRE_EM_BOLINHA = 60;

export interface SeloBase {
  origem: Origem;
  selo: string;
}

export interface GrupoDeResposta {
  /** Chave estável do grupo dentro do item. */
  chave: string;
  origem: Origem;
  selo: string;
  /** Nome do grupo para leitor de tela ("Resposta de [nome]" ou o selo da família). */
  nomeGrupo: string;
  /** Mostrar o selo neste grupo? Falso quando ele é o selo que a seção já disse no topo. */
  mostrarSelo: boolean;
  /** Cada opção marcada (e o texto livre curto) vira uma bolinha. */
  bolinhas: string[];
  /** Texto livre longo: parágrafo, com o mesmo selo do grupo. */
  paragrafo: string | null;
}

export interface ItemAgrupado {
  pergunta_id: string;
  titulo: string;
  grupos: GrupoDeResposta[];
}

export interface SecaoAgrupada {
  /** O selo dito uma vez sob o título da seção, ou `null` se as origens se misturam demais. */
  seloBase: SeloBase | null;
  itens: ItemAgrupado[];
}

function todasAsEntradas(secao: SecaoPerfil): EntradaPerfil[] {
  return secao.itens.flatMap((i) => i.entradas);
}

/**
 * O selo que vale para a seção inteira:
 * - uma origem só em toda a seção: é ela;
 * - várias origens, mas só um selo vindo da pessoa (ex.: "Com apoio de mãe ou pai", ou o selo vazio
 *   da pessoa sozinha) e o resto da família: o da pessoa é o base, e a família continua marcada em
 *   grupo próprio;
 * - senão (selos da pessoa diferentes entre si): nenhum, e cada grupo traz o seu.
 */
export function seloBaseDaSecao(secao: SecaoPerfil): SeloBase | null {
  const entradas = todasAsEntradas(secao);
  const distintos = new Map<string, SeloBase>();
  for (const e of entradas) distintos.set(e.selo, { origem: e.origem, selo: e.selo });
  if (distintos.size === 0) return null;
  if (distintos.size === 1) return [...distintos.values()][0] ?? null;
  const daPessoa = [...distintos.values()].filter((s) => s.origem !== 'familia');
  return daPessoa.length === 1 ? (daPessoa[0] ?? null) : null;
}

function paraGrupo(e: EntradaPerfil, indice: number, base: SeloBase | null): GrupoDeResposta {
  // O texto livre, quando existe, é sempre o último rótulo (ver `rotulosDe` no motor), com o
  // prefixo `Outro: "..."`. Na bolinha e no parágrafo entra só o texto da pessoa, sem prefixo e
  // sem aspas; o motor continua devolvendo o rótulo completo.
  const texto = e.rotulos.length > 0 ? e.texto_outro : null;
  const opcoes = texto !== null ? e.rotulos.slice(0, -1) : e.rotulos;
  const longo = texto !== null && texto.length > LIMITE_TEXTO_LIVRE_EM_BOLINHA;
  return {
    chave: `${e.origem}-${e.relacao ?? ''}-${e.e_acrescimo ? 'a' : 'p'}-${indice}`,
    origem: e.origem,
    selo: e.selo,
    nomeGrupo: e.nome_grupo,
    // Sem selo (a pessoa sozinha) não há o que mostrar; o nome acessível continua no grupo.
    mostrarSelo: e.selo !== '' && (base === null || e.selo !== base.selo),
    bolinhas: texto !== null && !longo ? [...opcoes, texto] : opcoes,
    paragrafo: longo ? texto : null,
  };
}

function agruparItem(item: ItemPerfil, base: SeloBase | null): ItemAgrupado {
  return {
    pergunta_id: item.pergunta_id,
    titulo: item.titulo,
    grupos: item.entradas.map((e, i) => paraGrupo(e, i, base)),
  };
}

export function agruparSecao(secao: SecaoPerfil): SecaoAgrupada {
  const seloBase = seloBaseDaSecao(secao);
  return { seloBase, itens: secao.itens.map((i) => agruparItem(i, seloBase)) };
}
