import type { SecaoPerfil } from '../../engine/perfil';
import { SECAO_CRISE } from '../questionario/tela';

/** As quatro perguntas do módulo crise que o diálogo mostra, na ordem do questionário. */
export const IDS_CRISE: readonly string[] = ['K01_durante', 'K02_toque', 'K03_falar', 'K04_depois'];

/**
 * A seção de crise de quem olha, só com as perguntas K01 a K04, ou `null` se não há o que mostrar.
 * Quem olha já vem filtrado: o dono recebe todas as seções e o convidado só as liberadas (D32),
 * então "o convidado não vê o botão sem a seção liberada" cai aqui sozinho. Resposta que é só
 * "Não sei" não conta: o botão só existe quando há alguma orientação de verdade.
 */
export function secaoDeCrise(secoes: SecaoPerfil[]): SecaoPerfil | null {
  const secao = secoes.find((s) => s.id === SECAO_CRISE);
  if (!secao) return null;
  const itens = secao.itens.filter((i) => IDS_CRISE.includes(i.pergunta_id));
  const temOrientacao = itens.some((i) => i.entradas.some((e) => !e.nao_sei));
  return temOrientacao ? { ...secao, itens } : null;
}
