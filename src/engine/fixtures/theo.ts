import type { RespostaSalva } from '../tipos';
import { resposta } from './util';

// THEO (fictício), 8 anos, responde com a mãe ("Eu, com ajuda"), modo figuras.
// Fonte: docs/pesquisa/questionario-perfil.md §7, caso 1. Dados só fictícios (regra 11).
// Escolhas desta fixture (a S11 reaproveita):
//  - A09 = autismo e A10 = mostrar: a condição entra no perfil pelo caminho da regra 4.
//  - X00 = agora_nao: sem seção de saúde opcional (alergia e contato ficam de fora).
//  - Seção de crise fica de fora (as perguntas dela não foram usadas aqui).

export const THEO = {
  nome: 'Theo',
  idade: 8,
  faixa: 'crianca',
  relacao: 'mae_pai',
} as const;

const DIA = '2026-11-20';
const eu = { origem: 'eu_com_ajuda', relacao: THEO.relacao } as const;
const mae = { origem: 'familia', relacao: THEO.relacao, acrescimo: true } as const;

/** Primeira sessão: a mãe e o Theo respondem juntos. */
const T1 = `${DIA}T10:00:00-03:00`;
/** Depois: a mãe acrescenta o que o Theo não diz sozinho. */
const T2 = `${DIA}T10:30:00-03:00`;

export const RESPOSTAS_THEO: RespostaSalva[] = [
  // Abertura
  resposta('A01_quem_responde', ['eu_com_ajuda'], { ...eu, criadoEm: T1 }),
  resposta('A02_relacao_ajudante', ['mae_pai'], { ...eu, criadoEm: T1 }),
  resposta('A03_nome', [], { ...eu, texto: 'Theo', criadoEm: T1 }),
  resposta('A04_faixa', ['crianca'], { ...eu, criadoEm: T1 }),
  resposta('A05_consentimento', ['autorizo'], {
    origem: 'familia',
    relacao: THEO.relacao,
    criadoEm: T1,
  }),
  resposta('A07_contextos_fazer', ['escola', 'lazer'], { ...eu, criadoEm: T1 }),
  resposta('A08_contextos_cuidado', ['saude'], { ...eu, criadoEm: T1 }),
  resposta('A09_condicao', ['autismo'], { ...eu, criadoEm: T1 }),
  resposta('A10_mostrar_condicao', ['mostrar'], { ...eu, criadoEm: T1 }),
  resposta('A11_como_prefere', ['figuras'], { ...eu, criadoEm: T1 }),
  resposta('X00_quer_saude', ['agora_nao'], { ...eu, criadoEm: T1 }),

  // Núcleo: respostas do Theo (com ajuda da mãe)
  resposta('N01_gosto', ['natureza', 'jogos'], { ...eu, texto: 'trens', criadoEm: T1 }),
  resposta('N02_admiram', ['memoria'], { ...eu, criadoEm: T1 }),
  resposta('N03_comunico', ['falando', 'sim_nao'], { ...eu, criadoEm: T1 }),
  resposta('N04_explicar', ['mostrar', 'um_passo'], { ...eu, criadoEm: T1 }),
  resposta('N05_incomoda', ['barulho', 'multidao'], { ...eu, criadoEm: T1 }),
  resposta('N05a_ajuda_sensorial', ['fone', 'pausa'], { ...eu, criadoEm: T1 }),
  resposta('N06_mudanca', ['muito'], { ...eu, criadoEm: T1 }),
  resposta('N06a_avisos', ['agenda', 'depois'], { ...eu, criadoEm: T1 }),
  resposta('N07_sinais', [], { ...eu, naoSei: true, criadoEm: T1 }),
  resposta('N08_acalma', ['objeto', 'lugar_calmo'], { ...eu, criadoEm: T1 }),
  resposta('N09_nao_ajuda', ['perguntas', 'falar_alto'], { ...eu, criadoEm: T1 }),
  resposta('N10_pedir_ajuda', ['nao_consigo'], { ...eu, criadoEm: T1 }),
  resposta('N11_importante', ['saber', 'pausas'], { ...eu, criadoEm: T1 }),
  resposta('N12_recado', [], {
    ...eu,
    texto: 'Eu gosto de trens. Se o barulho for alto eu preciso sair.',
    criadoEm: T1,
  }),

  // Núcleo: o que a mãe acrescenta (nunca apaga a resposta dele; aparece ao lado)
  resposta('N02_admiram', [], {
    ...mae,
    texto: 'sabe o nome de todas as estações de trem',
    criadoEm: T2,
  }),
  resposta('N03_comunico', [], {
    ...mae,
    texto: 'quando fica muito agitado, para de falar e aponta',
    criadoEm: T2,
  }),
  resposta('N07_sinais', ['cobrir', 'mexer'], { ...mae, criadoEm: T2 }),

  // Escola
  resposta('E01_sentar', ['porta'], { ...eu, criadoEm: T1 }),
  resposta('E02_tarefa_longa', ['partes', 'quanto_falta'], { ...eu, criadoEm: T1 }),
  resposta('E03_ler_voz_alta', ['prefiro_nao'], { ...eu, criadoEm: T1 }),
  resposta('E04_provas', ['sala_calma', 'uma_por_vez'], { ...eu, criadoEm: T1 }),

  // Saúde
  resposta('S01_antes_consulta', ['passo_a_passo', 'esperar_fora', 'objeto'], {
    ...eu,
    criadoEm: T1,
  }),
  resposta('S02_exame', ['explicar_antes', 'mostrar'], { ...eu, criadoEm: T1 }),
  resposta('S03_dor', [], { ...eu, naoSei: true, criadoEm: T1 }),
  resposta('S03_dor', ['fico_diferente', 'nao_percebo'], { ...mae, criadoEm: T2 }),
  resposta('S04_com_quem_falar', ['os_dois'], { ...eu, criadoEm: T1 }),

  // Esporte e lazer
  resposta('L01_aprender_movimento', ['vendo', 'junto'], { ...eu, criadoEm: T1 }),
  resposta('L02_perder', ['muito'], { ...eu, criadoEm: T1 }),
  resposta('L03_treino', ['lugar_pausa', 'falar_perto'], { ...eu, criadoEm: T1 }),
  resposta('L04_contato', ['se_avisar'], { ...eu, criadoEm: T1 }),
];
