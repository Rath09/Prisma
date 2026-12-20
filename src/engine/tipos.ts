// Tipos do motor do questionário. Escritos à mão a partir de docs/arquitetura.md §4.1
// e de src/data/questionario-perfil.json. Só tipos: nenhum código aqui.
//
// Campos que o JSON ainda pode não ter (texto_curto, texto_curto_familia, texto_eu_infantil e as
// perguntas novas A09–A13) são opcionais, para o motor funcionar com o JSON de hoje e com o de amanhã.

export type FaixaEtaria = 'crianca' | 'adolescente' | 'adulto';

export type TipoPergunta = 'auto' | 'unica' | 'multipla' | 'escala3' | 'texto_curto';

export type PapelVisualizacao =
  'professor' | 'saude' | 'terapeuta' | 'trabalho' | 'lazer' | 'cuidador' | 'familia';

/** Quem escreveu a resposta (campo `origem` do modelo_resposta). */
export type Origem = 'eu' | 'eu_com_ajuda' | 'familia';

/** Valores especiais que o showIf entende além dos valores das opções. */
export const VALOR_NAO_SEI = '_nao_sei';
export const VALOR_PULOU = '_pulou';
export const VALOR_OUTRO = '_outro';

// ---------------------------------------------------------------- showIf

export type OperadorShowIf = 'igual' | 'em' | 'inclui' | 'inclui_algum' | 'respondida';

export interface Condicao {
  /** id da pergunta cuja resposta é consultada */
  campo: string;
  op: OperadorShowIf;
  /** string, lista de strings ou (em `respondida`) um booleano; ver showIf.ts */
  valor?: string | string[] | boolean;
}

export interface TodosShowIf {
  todos: ShowIfNo[];
}

export interface AlgumShowIf {
  algum: ShowIfNo[];
}

export type ShowIfNo = Condicao | TodosShowIf | AlgumShowIf;

/** `null` ou ausente = sempre visível. */
export type ShowIf = ShowIfNo | null;

// ---------------------------------------------------------------- questionário

export interface Pictograma {
  busca_arasaac_pt: string;
}

export interface Opcao {
  valor: string;
  rotulo: string;
  /** Só quando a família responde (pergunta em 3ª pessoa). */
  rotulo_familia?: string;
  /** Rótulo curto (preferência "texto curto"). */
  texto_curto?: string;
  texto_curto_familia?: string;
  pictograma?: Pictograma;
  showIf?: ShowIf;
  /** Ex.: "Prefiro não dizer" em A09: marcar esta opção desmarca as outras (e vice-versa). */
  exclusiva?: boolean;
}

export interface Pergunta {
  id: string;
  secao: string;
  tipo: TipoPergunta;
  texto_eu: string;
  texto_familia: string;
  /** Versão para criança (usada quando o nível de leitura é infantil). */
  texto_eu_infantil?: string;
  /** Versão curta (≤ 6 palavras) para quem prefere texto curto. */
  texto_curto?: string;
  /** Versão curta em 3ª pessoa, para quem responde pela família. */
  texto_curto_familia?: string;
  /** Frase de apoio sob o título (1ª pessoa) e a versão de quem responde pela família (S40). */
  apoio_eu?: string;
  apoio_familia?: string;
  /**
   * Bloco do questionário a que a pergunta pertence (D28, S40). Só as perguntas do núcleo trazem
   * isto: "essencial" ou "mais_sobre_mim". As demais usam o id da seção; um aprofundamento herda o
   * bloco da pergunta de que parte. Ver src/engine/blocos.ts.
   */
  bloco?: string;
  /** Pergunta de texto: mais de 1 linha vira área de texto (ex.: o espaço aberto N13). */
  linhas?: number;
  opcoes: Opcao[];
  permite_outro?: boolean;
  /** Valor pré-selecionado (ex.: A10 = "so_adaptar"). */
  valor_padrao?: string;
  permite_nao_sei?: boolean;
  permite_pular?: boolean;
  showIf?: ShowIf;
  obrigatoria?: boolean;
  sensivel?: boolean;
  visibilidade_padrao?: PapelVisualizacao[];
  faixa_etaria: FaixaEtaria[];
  conta_no_contador?: boolean;
  tempo_estimado_seg?: number;
  /** id da pergunta que esta aprofunda; aprofundamento nunca entra no contador. */
  aprofundamento_de?: string;
  /** Texto de aviso mostrado antes de um aprofundamento ("Mais 1 pergunta sobre isso"). */
  aviso_antes?: string;
  perfil_titulo?: string;
  derivacao?: string;
  nota?: string;
}

export interface Secao {
  id: string;
  titulo: string;
  conta_no_contador?: boolean;
  /** Formato "id_da_pergunta=valor": a seção só entra se a resposta incluir o valor. */
  ligada_por?: string;
}

export interface Questionario {
  versao: string;
  nome: string;
  papeis_visualizacao: Record<PapelVisualizacao, string>;
  tipos: TipoPergunta[];
  showIf_sintaxe?: unknown;
  regras_texto?: Record<string, string>;
  modelo_resposta?: Record<string, string>;
  secoes: Secao[];
  perguntas: Pergunta[];
}

/**
 * Perguntas novas da abertura (docs/arquitetura.md §4.1, fechadas pela S03): meio da autorização,
 * condição, mostrar a condição, como prefere (ler|ouvir|figuras), texto (curto|completo) e ritmo
 * (com_pausas|tudo_bem). Aqui só os ids; o conteúdo vive no JSON.
 */
export type IdAberturaPreferencias =
  | 'A06a_meio_autorizacao'
  | 'A09_condicao'
  | 'A10_mostrar_condicao'
  | 'A11_como_prefere'
  | 'A12_texto'
  | 'A13_ritmo';

// ---------------------------------------------------------------- respostas

/** Resposta de uma pergunta (parte do modelo_resposta que o motor usa). */
export interface Resposta {
  /** valores das opções escolhidas; vazio se só "Não sei", "Pular" ou texto livre */
  valores: string[];
  /** texto digitado em "Outro" (ou o texto de uma pergunta `texto_curto`) */
  texto_outro?: string | null;
  /** a pessoa escolheu "Não sei" */
  nao_sei?: boolean;
  /** a pessoa escolheu "Pular" */
  pulou?: boolean;
}

/** Respostas por id de pergunta. */
export type Respostas = Record<string, Resposta | undefined>;

// ---------------------------------------------------------------- preferências (§4.2)

export interface Prefs {
  modoLeitura: 'ler' | 'ouvir' | 'figuras';
  ouvirAuto: boolean;
  textoCurto: boolean;
  pictogramas: 'todas' | 'algumas' | 'nenhuma';
  fonte: 'normal' | 'grande';
  pausaACada: number | null;
  textoLivre: 'opcional' | 'oculto';
}

/**
 * Apoios que a tabela da §4.2 cita além dos campos de `Prefs` (contador sempre visível, progresso em
 * destaque, respostas por toque, texto infantil...). Todos booleanos; "mais apoiado" = ligado.
 */
export interface ApoiosPreset {
  contadorSempreVisivel: boolean;
  progressoEmDestaque: boolean;
  opcoesConcretas: boolean;
  respostasPorToque: boolean;
  espacamentoLeitura: boolean;
  textoInfantil: boolean;
  sugerirModoComAjuda: boolean;
}

// ---------------------------------------------------------------- respostas salvas (perfil)

/**
 * Resposta como o banco guarda (modelo_resposta do JSON, §5): uma linha por autoria. A mesma pergunta
 * pode ter várias, de origens diferentes; o perfil nunca as mescla.
 */
export interface RespostaSalva extends Resposta {
  pergunta_id: string;
  origem: Origem;
  /** Valor de A02 (ex.: `mae_pai`) quando a origem é `eu_com_ajuda` ou `familia`. */
  ajudante_relacao?: string | null;
  /** A família acrescentando ao que a pessoa disse (não apaga a original). */
  e_acrescimo?: boolean;
  /** Data ISO 8601. */
  criado_em: string;
  aprovado_pela_pessoa?: boolean | null;
}
