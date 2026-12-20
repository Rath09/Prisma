import type { SecaoPerfil as SecaoMontada } from '../../engine/perfil';
import { agruparSecao } from './grupos-secao';

/** "20/11/2026" para uma data ISO 8601; texto vazio se a data não existir. */
export function formatarData(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return '';
  return new Date(t).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/**
 * O que o botão "Ouvir esta seção" lê: título da seção, quem disse (uma vez, como na tela) e, para
 * cada item, o título e o que disse. Só o grupo de outra origem repete o selo dele (regra 3). As
 * pausas vêm dos pontos finais.
 */
export function textoParaOuvir(secao: SecaoMontada): string {
  const { seloBase, itens } = agruparSecao(secao);
  const partes = [`${secao.titulo}.`];
  if (seloBase?.selo) partes.push(`${seloBase.selo}.`);
  for (const item of itens) {
    partes.push(`${item.titulo}.`);
    for (const g of item.grupos) {
      const falas = [...g.bolinhas, ...(g.paragrafo ? [g.paragrafo] : [])].join(', ');
      partes.push(g.mostrarSelo ? `${g.selo}: ${falas}.` : `${falas}.`);
    }
  }
  return partes.join(' ');
}
