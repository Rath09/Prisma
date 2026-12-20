import type { FaixaEtaria, Opcao, Origem, Pergunta } from './tipos';

export type VarianteTexto = 'eu' | 'familia' | 'infantil' | 'curto';

export type NivelLeitura = 'normal' | 'infantil';

export interface OpcoesTexto {
  /** Quem está respondendo (A01) ou quem escreveu a resposta que se exibe. */
  origem: Origem;
  /** Faixa da pessoa do perfil; `crianca` liga o texto infantil, salvo `nivelLeitura` explícito. */
  faixa?: FaixaEtaria | null;
  /** Nível de leitura (AU09). Se faltar: `infantil` para criança, `normal` para o resto. */
  nivelLeitura?: NivelLeitura;
  /** Preferência "texto curto" (camada 1/2). */
  textoCurto?: boolean;
  /** Nome ou apelido (A03_nome), que entra no lugar de `[nome]`. */
  nome?: string | null;
  /** Usado no lugar de `[nome]` quando o nome ainda não foi dado. */
  nomeAusente?: string;
}

export interface TextoEscolhido {
  texto: string;
  variante: VarianteTexto;
}

/** Idade em anos para faixa etária (regra do produto: criança até 11, adolescente 12 a 17, adulto 18+). */
export function faixaPorIdade(anos: number): FaixaEtaria {
  if (anos <= 11) return 'crianca';
  if (anos <= 17) return 'adolescente';
  return 'adulto';
}

/** Troca `[nome]` pelo nome da pessoa (ou por `ausente` quando ainda não há nome). */
export function aplicarNome(texto: string, nome?: string | null, ausente = 'a pessoa'): string {
  const limpo = (nome ?? '').trim();
  return texto.replaceAll('[nome]', limpo === '' ? ausente : limpo);
}

function nivel(opcoes: OpcoesTexto): NivelLeitura {
  return opcoes.nivelLeitura ?? (opcoes.faixa === 'crianca' ? 'infantil' : 'normal');
}

function primeiroPreenchido(candidatos: [VarianteTexto, string | undefined][]): TextoEscolhido {
  for (const [variante, texto] of candidatos) {
    if (texto !== undefined && texto.trim() !== '') return { texto, variante };
  }
  return { texto: '', variante: 'eu' };
}

/**
 * Escolhe o texto da pergunta.
 *  - Origem família: `texto_familia`; com texto curto ligado, `texto_curto_familia` (nunca o
 *    `texto_curto`, que fala na 1ª pessoa).
 *  - Origem eu / eu com ajuda: `texto_eu_infantil` quando o nível de leitura é infantil (criança);
 *    senão `texto_curto` se a pessoa prefere texto curto; senão `texto_eu`.
 *  - Falta a variante pedida: cai na seguinte (infantil > curto > eu > família), nunca fica vazio
 *    se a pergunta tem algum texto.
 * `[nome]` é substituído em qualquer variante.
 */
export function textoDaPergunta(pergunta: Pergunta, opcoes: OpcoesTexto): TextoEscolhido {
  const curto = opcoes.textoCurto === true;
  const ordem: [VarianteTexto, string | undefined][] = [];
  if (opcoes.origem === 'familia') {
    if (curto) ordem.push(['curto', pergunta.texto_curto_familia]);
    ordem.push(['familia', pergunta.texto_familia], ['eu', pergunta.texto_eu]);
  } else {
    if (nivel(opcoes) === 'infantil') ordem.push(['infantil', pergunta.texto_eu_infantil]);
    if (curto) ordem.push(['curto', pergunta.texto_curto]);
    ordem.push(['eu', pergunta.texto_eu], ['familia', pergunta.texto_familia]);
  }
  const escolhido = primeiroPreenchido(ordem);
  return {
    texto: aplicarNome(escolhido.texto, opcoes.nome, opcoes.nomeAusente),
    variante: escolhido.variante,
  };
}

/**
 * Frase de apoio sob o título: `apoio_familia` quando a família responde, senão `apoio_eu`.
 * Sem apoio no JSON, `null`. Falta a variante pedida: cai na outra. `[nome]` é substituído.
 */
export function apoioDaPergunta(pergunta: Pergunta, opcoes: OpcoesTexto): string | null {
  const ordem =
    opcoes.origem === 'familia'
      ? [pergunta.apoio_familia, pergunta.apoio_eu]
      : [pergunta.apoio_eu, pergunta.apoio_familia];
  const achado = ordem.find((t) => t !== undefined && t.trim() !== '');
  return achado === undefined ? null : aplicarNome(achado, opcoes.nome, opcoes.nomeAusente);
}

/**
 * Escolhe o rótulo da opção.
 *  - Origem família: `rotulo_familia` (senão `rotulo`); com texto curto, `texto_curto_familia`,
 *    senão `texto_curto`, senão o rótulo de família.
 *  - Origem eu / eu com ajuda: `rotulo`; com texto curto, `texto_curto` (senão `rotulo`).
 * Os `texto_curto` das opções são rótulos neutros (ex.: "Autismo", "Sim, autorizou").
 */
export function rotuloDaOpcao(opcao: Opcao, opcoes: OpcoesTexto): string {
  const curto = opcoes.textoCurto === true;
  const candidatos: (string | undefined)[] =
    opcoes.origem === 'familia'
      ? [
          ...(curto ? [opcao.texto_curto_familia, opcao.texto_curto] : []),
          opcao.rotulo_familia,
          opcao.rotulo,
        ]
      : [...(curto ? [opcao.texto_curto] : []), opcao.rotulo];
  const achado = candidatos.find((t) => t !== undefined && t.trim() !== '') ?? '';
  return aplicarNome(achado, opcoes.nome, opcoes.nomeAusente);
}
