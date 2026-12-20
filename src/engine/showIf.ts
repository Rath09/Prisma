import type { Condicao, Resposta, Respostas, ShowIf, ShowIfNo } from './tipos';
import { VALOR_NAO_SEI, VALOR_OUTRO, VALOR_PULOU } from './tipos';

/**
 * Valores que a resposta "tem" para fins de showIf: as opções escolhidas mais os valores especiais.
 *  - `_outro`: a pessoa digitou um texto em "Outro" (ou marcou `_outro` direto).
 *  - `_nao_sei`: escolheu "Não sei".
 *  - `_pulou`: escolheu "Pular".
 * Pergunta sem resposta tem lista vazia.
 */
export function valoresEfetivos(resposta: Resposta | undefined): string[] {
  if (!resposta) return [];
  const valores = [...resposta.valores];
  const temTextoOutro = (resposta.texto_outro ?? '').trim() !== '';
  if (temTextoOutro && !valores.includes(VALOR_OUTRO)) valores.push(VALOR_OUTRO);
  if (resposta.nao_sei && !valores.includes(VALOR_NAO_SEI)) valores.push(VALOR_NAO_SEI);
  if (resposta.pulou && !valores.includes(VALOR_PULOU)) valores.push(VALOR_PULOU);
  return valores;
}

/** Existe resposta de verdade? "Não sei" e "Pular" não contam; texto em "Outro" conta. */
export function temRespostaDeVerdade(resposta: Resposta | undefined): boolean {
  return valoresEfetivos(resposta).some((v) => v !== VALOR_NAO_SEI && v !== VALOR_PULOU);
}

function comoLista(valor: Condicao['valor']): string[] {
  if (Array.isArray(valor)) return valor;
  if (typeof valor === 'string') return [valor];
  return [];
}

/**
 * Avalia uma condição simples contra as respostas.
 *
 *  - `igual`: os valores da resposta são exatamente o valor dado (sem sobrar nem faltar).
 *  - `em`: a resposta tem algum valor e todos eles estão na lista (resposta única: "o valor está na lista").
 *  - `inclui`: a resposta contém o valor (resposta múltipla).
 *  - `inclui_algum`: a resposta contém pelo menos um dos valores da lista.
 *  - `respondida`: há resposta de verdade (`valor: false` inverte: "ainda sem resposta").
 *
 * Pergunta sem resposta: todos os operadores dão falso, menos `respondida` com `valor: false`.
 */
export function avaliarCondicao(condicao: Condicao, respostas: Respostas): boolean {
  const efetivos = valoresEfetivos(respostas[condicao.campo]);

  switch (condicao.op) {
    case 'respondida': {
      const respondida = temRespostaDeVerdade(respostas[condicao.campo]);
      return condicao.valor === false ? !respondida : respondida;
    }
    case 'igual': {
      const alvo = comoLista(condicao.valor);
      if (efetivos.length === 0 || alvo.length === 0) return false;
      return efetivos.length === alvo.length && efetivos.every((v) => alvo.includes(v));
    }
    case 'em': {
      const lista = comoLista(condicao.valor);
      return efetivos.length > 0 && efetivos.every((v) => lista.includes(v));
    }
    case 'inclui': {
      const alvo = comoLista(condicao.valor);
      return alvo.length > 0 && alvo.every((v) => efetivos.includes(v));
    }
    case 'inclui_algum': {
      const lista = comoLista(condicao.valor);
      return efetivos.some((v) => lista.includes(v));
    }
    default:
      // Operador desconhecido (JSON novo com motor velho): esconde, nunca mostra por engano.
      return false;
  }
}

function ehTodos(no: ShowIfNo): no is { todos: ShowIfNo[] } {
  return 'todos' in no;
}

function ehAlgum(no: ShowIfNo): no is { algum: ShowIfNo[] } {
  return 'algum' in no;
}

/**
 * Avalia um showIf completo. `null`/`undefined` = sempre visível.
 * `todos` = E (lista vazia dá verdadeiro); `algum` = OU (lista vazia dá falso). Combinadores aninham.
 */
export function avaliarShowIf(showIf: ShowIf | undefined, respostas: Respostas): boolean {
  if (showIf === null || showIf === undefined) return true;
  if (ehTodos(showIf)) return showIf.todos.every((no) => avaliarShowIf(no, respostas));
  if (ehAlgum(showIf)) return showIf.algum.some((no) => avaliarShowIf(no, respostas));
  return avaliarCondicao(showIf, respostas);
}
