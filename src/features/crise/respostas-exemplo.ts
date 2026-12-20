import { resposta } from '../../engine/fixtures';
import type { RespostaSalva } from '../../engine/tipos';

// Respostas fictícias do módulo crise (K01 a K04) para testes, página de exemplo e capturas (regra 11).
// Os perfis Theo e Bruno não têm esta seção; aqui ela entra por cima, sem mexer nas fixtures do motor.
// Iguais às da migração 0008 (o Theo que está no ar) e a docs/pesquisa/questionario-perfil.md §7
// (as duas dizem o mesmo): se uma mudar, mude esta junto.

const DIA = '2026-11-20';
const T1 = `${DIA}T10:00:00-03:00`;
const T2 = `${DIA}T10:30:00-03:00`;
const pessoa = { origem: 'eu_com_ajuda', relacao: 'mae_pai' } as const;
const mae = { origem: 'familia', relacao: 'mae_pai', acrescimo: true } as const;

/** Respostas de crise: o Theo com a mãe, mais um acréscimo só da mãe em K02 (grupo próprio). */
export const RESPOSTAS_CRISE_THEO: RespostaSalva[] = [
  resposta('K01_durante', ['falar_pouco', 'espaco', 'objeto'], { ...pessoa, criadoEm: T1 }),
  resposta('K02_toque', ['se_deixar'], { ...pessoa, criadoEm: T1 }),
  resposta('K03_falar', ['as_vezes'], { ...pessoa, criadoEm: T1 }),
  resposta('K04_depois', ['descanso', 'agua'], { ...pessoa, criadoEm: T1 }),
  resposta('K02_toque', [], {
    ...mae,
    texto: 'abraço apertado, só depois que parar de gritar',
    criadoEm: T2,
  }),
];

/**
 * Devolve as respostas de `base` com o módulo crise ligado: A08 passa a incluir `crise` (é o que
 * faz a seção existir) e as respostas de `RESPOSTAS_CRISE_THEO` entram no fim. Com `ligar` falso,
 * devolve `base` como veio (a página de exemplo escolhe pela URL).
 */
export function comModuloCrise(base: RespostaSalva[], ligar = true): RespostaSalva[] {
  if (!ligar) return base;
  const semA08 = base.filter((r) => r.pergunta_id !== 'A08_contextos_cuidado');
  const a08 = base.find((r) => r.pergunta_id === 'A08_contextos_cuidado');
  const valores = [...new Set([...(a08?.valores ?? []), 'crise'])];
  const nova: RespostaSalva = a08
    ? { ...a08, valores }
    : resposta('A08_contextos_cuidado', valores, { ...pessoa, criadoEm: T1 });
  return [...semA08, nova, ...RESPOSTAS_CRISE_THEO];
}
