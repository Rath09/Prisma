import { ID_RELACAO, type EntradaPerfil, type SecaoPerfil } from '../../engine/perfil';
import { rotuloDaOpcao, textoDaPergunta } from '../../engine/textos';
import type { Origem, Questionario, Respostas } from '../../engine/tipos';
import { caminhoPictograma } from '../questionario/tela';
import { textoMontadoComAjuda, textoMontadoPelaFamilia, TEXTOS_PERFIL } from './textos-perfil';

// O que o cartão de apresentação (S37a) tira do que o motor já montou. Funções puras: nada de texto
// inventado aqui. A linha de contexto, o "Sou assim:" e as bolhas do "O que me ajuda" só repetem
// respostas que a pessoa (ou a família, com o selo) deu; sem a resposta, o pedaço não aparece.

export const ID_FAIXA = 'A04_faixa';
export const ID_QUEM_RESPONDE_PERFIL = 'A01_quem_responde';
/** "Um recado sobre mim": a frase livre que a pessoa deixa para quem vai ler o perfil. */
export const ID_RECADO = 'N12_recado';

export type IdBlocoDoCartao = 'comunico' | 'ajuda' | 'evite';

/**
 * Os três blocos do cartão curto (S49, D32), na ordem em que aparecem, e as perguntas de cada um
 * (na ordem das bolhas). Todas são da seção `nucleo`: sem ela liberada, não há cartão.
 */
export const BLOCOS_DO_CARTAO: readonly {
  id: IdBlocoDoCartao;
  perguntas: readonly string[];
}[] = [
  {
    id: 'comunico',
    perguntas: ['N03_comunico', 'N03a_caa', 'N04_explicar', 'N10_pedir_ajuda', 'N10a_sinal'],
  },
  { id: 'ajuda', perguntas: ['N05a_ajuda_sensorial', 'N08_acalma', 'N06a_avisos'] },
  { id: 'evite', perguntas: ['N09_nao_ajuda', 'N05_incomoda'] },
];

function minusculaInicial(texto: string): string {
  return texto === '' ? texto : texto.charAt(0).toLocaleLowerCase('pt-BR') + texto.slice(1);
}

function rotuloDaOpcaoPorValor(q: Questionario, perguntaId: string, valor: string | undefined) {
  if (!valor) return null;
  const opcao = q.perguntas.find((p) => p.id === perguntaId)?.opcoes.find((o) => o.valor === valor);
  return opcao?.rotulo ?? null;
}

/**
 * Linha de contexto sob o nome do dono: "[faixa de idade] · [quem montou]". Sem diagnóstico
 * (regra 4): só idade e quem montou. Cada parte some se a resposta não existe.
 */
export function linhaDeContexto(q: Questionario, respostas: Respostas): string | null {
  const faixa = rotuloDaOpcaoPorValor(q, ID_FAIXA, respostas[ID_FAIXA]?.valores[0]);
  const relacaoValor = respostas[ID_RELACAO]?.valores[0];
  const relacao = rotuloDaOpcaoPorValor(q, ID_RELACAO, relacaoValor);
  const relacaoMinuscula = relacao ? minusculaInicial(relacao) : null;

  let quem: string | null = null;
  switch (respostas[ID_QUEM_RESPONDE_PERFIL]?.valores[0]) {
    case 'eu':
      quem = TEXTOS_PERFIL.montadoPelaPessoa;
      break;
    case 'eu_com_ajuda':
      quem = textoMontadoComAjuda(relacaoMinuscula);
      break;
    case 'familia':
      quem = textoMontadoPelaFamilia(relacaoMinuscula);
      break;
  }
  const partes = [faixa, quem].filter((p): p is string => p !== null && p !== '');
  return partes.length > 0 ? partes.join(' · ') : null;
}

export interface SouAssim {
  texto: string;
  /** Selo da origem (regra 3): vazio (a pessoa sozinha) ou "Com apoio de [relação]". */
  selo: string;
  /** Origem para leitor de tela ("Resposta de [nome]" ou com o selo), como o grupo da seção. */
  nomeGrupo: string;
}

/**
 * Frase do "Sou assim:": o recado (N12) que a própria pessoa escreveu, sozinha ou com apoio. O
 * recado que só a família escreveu não entra aqui (o rótulo "Sou assim" seria a voz da pessoa):
 * ele continua na seção, com o selo "A família diz".
 */
export function souAssim(secoes: SecaoPerfil[]): SouAssim | null {
  for (const secao of secoes) {
    const item = secao.itens.find((i) => i.pergunta_id === ID_RECADO);
    const entrada = item?.entradas.find(
      (e) => e.origem !== 'familia' && !e.nao_sei && e.texto_outro !== null,
    );
    if (entrada?.texto_outro) {
      return { texto: entrada.texto_outro, selo: entrada.selo, nomeGrupo: entrada.nome_grupo };
    }
  }
  return null;
}

export interface Bolha {
  chave: string;
  rotulo: string;
  /** Caminho do pictograma, ou `null` se a opção não tem. */
  figura: string | null;
  /** Texto livre escrito por quem respondeu ("Outro" ou pergunta de texto): bolha sem pictograma. */
  livre?: boolean;
}

export interface GrupoDeBolhas {
  origem: Origem;
  /** Selo da origem (regra 3); vazio para a pessoa sozinha, que não leva selo visível. */
  selo: string;
  /** Nome do grupo para leitor de tela ("Resposta de [nome]" ou o selo da família). */
  nomeGrupo: string;
  bolhas: Bolha[];
}

/**
 * Bolhas de uma lista de perguntas (S49 generalizou o antigo "O que me ajuda"): as opções marcadas,
 * com o pictograma da opção, na ordem de `ids`. Um grupo por origem (pessoa, depois família), cada
 * um com o seu selo: a resposta da família nunca se mistura com a da pessoa (regra 3). O texto livre
 * ("Outro" escrito, ou pergunta de texto como "Meu app ou prancha") vira bolha sem pictograma; a
 * pergunta de texto leva o título curto na frente, para a bolha não ficar solta. Só entra o que
 * está nas seções recebidas, então o convidado vê bolhas apenas das seções liberadas para ele.
 */
export function bolhasDePerguntas(
  q: Questionario,
  secoes: SecaoPerfil[],
  nome: string | null,
  ids: readonly string[],
): GrupoDeBolhas[] {
  const grupos = new Map<string, GrupoDeBolhas>();
  const itens = secoes.flatMap((s) => s.itens);

  function poeNoGrupo(entrada: EntradaPerfil, bolha: Bolha) {
    const chaveGrupo = `${entrada.origem}|${entrada.selo}`;
    const grupo = grupos.get(chaveGrupo) ?? {
      origem: entrada.origem,
      selo: entrada.selo,
      nomeGrupo: entrada.nome_grupo,
      bolhas: [],
    };
    if (!grupo.bolhas.some((b) => b.chave === bolha.chave)) grupo.bolhas.push(bolha);
    grupos.set(chaveGrupo, grupo);
  }

  for (const id of ids) {
    const pergunta = q.perguntas.find((p) => p.id === id);
    const item = itens.find((i) => i.pergunta_id === id);
    if (!pergunta || !item) continue;
    for (const entrada of item.entradas) {
      for (const valor of entrada.valores) {
        const opcao = pergunta.opcoes.find((o) => o.valor === valor);
        if (!opcao) continue;
        poeNoGrupo(entrada, {
          chave: `${id}:${valor}`,
          rotulo: rotuloDaOpcao(opcao, { origem: entrada.origem, nome, textoCurto: true }),
          figura: opcao.pictograma ? caminhoPictograma(opcao.pictograma.busca_arasaac_pt) : null,
        });
      }
      const livre = entrada.texto_outro?.trim();
      if (livre) {
        const titulo =
          pergunta.tipo === 'texto_curto'
            ? textoDaPergunta(pergunta, { origem: entrada.origem, nome, textoCurto: true }).texto
            : null;
        poeNoGrupo(entrada, {
          chave: `${id}:livre:${livre}`,
          rotulo: titulo ? `${titulo}: ${livre}` : livre,
          figura: null,
          livre: true,
        });
      }
    }
  }
  const ordem = (o: Origem) => (o === 'familia' ? 1 : 0);
  return [...grupos.values()].sort((a, b) => ordem(a.origem) - ordem(b.origem));
}

export interface BlocoDoCartao {
  id: IdBlocoDoCartao;
  grupos: GrupoDeBolhas[];
}

/** Os blocos do cartão curto que têm resposta; bloco sem resposta não aparece (D32). */
export function blocosDoCartao(
  q: Questionario,
  secoes: SecaoPerfil[],
  nome: string | null,
): BlocoDoCartao[] {
  return BLOCOS_DO_CARTAO.map((b) => ({
    id: b.id,
    grupos: bolhasDePerguntas(q, secoes, nome, b.perguntas),
  })).filter((b) => b.grupos.length > 0);
}
