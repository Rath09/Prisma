import type { RespostaSalva } from '../tipos';
import { resposta } from './util';

// BRUNO (fictício), 24 anos, TDAH + dislexia, responde sozinho ("Só eu").
// Fonte: docs/pesquisa/questionario-perfil.md §7, caso 2. Dados só fictícios (regra 11).
// Escolhas desta fixture (a S11 reaproveita):
//  - A09 = tdah + dislexia e A10 = so_adaptar: a condição só adapta o questionário e NÃO vai ao perfil.
//    (O §7 mostra "Diagnóstico: TDAH, Dislexia" para a psicóloga; esta fixture segue a regra 4 à risca.)
//  - X00 = agora_nao: sem seção de saúde opcional.
//  - A13 = tudo_bem: ele dispensa as pausas que o preset de TDAH sugeriria (preferência vence preset).

export const BRUNO = {
  nome: 'Bruno',
  idade: 24,
  faixa: 'adulto',
} as const;

const T = '2026-11-18T19:00:00-03:00';
const eu = { origem: 'eu', criadoEm: T } as const;

export const RESPOSTAS_BRUNO: RespostaSalva[] = [
  // Abertura
  resposta('A01_quem_responde', ['eu'], eu),
  resposta('A03_nome', [], { ...eu, texto: 'Bruno' }),
  resposta('A04_faixa', ['adulto'], eu),
  resposta('A07_contextos_fazer', ['escola', 'trabalho'], eu),
  resposta('A08_contextos_cuidado', ['saude', 'terapia'], eu),
  resposta('A09_condicao', ['tdah', 'dislexia'], eu),
  resposta('A10_mostrar_condicao', ['so_adaptar'], eu),
  resposta('A13_ritmo', ['tudo_bem'], eu),
  resposta('X00_quer_saude', ['agora_nao'], eu),

  // Núcleo (tudo da própria pessoa, sem selo visível)
  resposta('N01_gosto', ['jogos', 'musica'], { ...eu, texto: 'programação' }),
  resposta('N02_admiram', ['criatividade', 'conhecimento'], eu),
  resposta('N03_comunico', ['escrevendo'], eu),
  resposta('N04_explicar', ['escrita', 'figura'], eu),
  resposta('N05_incomoda', ['barulho', 'luz'], eu),
  resposta('N05a_ajuda_sensorial', ['fone'], eu),
  resposta('N06_mudanca', ['um_pouco'], eu),
  resposta('N06a_avisos', ['escrito', 'antes'], eu),
  resposta('N07_sinais', ['mexer', 'silencio'], eu),
  resposta('N08_acalma', ['musica'], { ...eu, texto: 'caminhar 5 min' }),
  resposta('N09_nao_ajuda', ['perguntas', 'plateia'], eu),
  resposta('N10_pedir_ajuda', ['mensagem'], eu),
  resposta('N11_importante', ['tempo', 'acreditar'], eu),
  resposta('N12_recado', [], {
    ...eu,
    texto: 'Leio devagar e troco letras. Prefiro receber o texto antes da reunião.',
  }),

  // Escola (faculdade)
  resposta('E01_sentar', ['longe_barulho'], eu),
  resposta('E02_tarefa_longa', ['lista', 'mais_tempo'], eu),
  resposta('E03_ler_voz_alta', ['se_escolher'], eu),
  resposta('E04_provas', ['mais_tempo', 'ler_para_mim'], eu),

  // Trabalho
  resposta('W01_instrucoes', ['escrito', 'um_pedido', 'resumo_reuniao'], eu),
  resposta('W02_ambiente', ['fone', 'pausas'], eu),
  resposta('W03_feedback', ['escrito', 'exemplo'], eu),
  resposta('W04_social', ['mensagem', 'pauta'], eu),

  // Terapia
  resposta('T01_objetivos', ['organizacao', 'medo'], eu),
  resposta('T02_sentimentos', ['escrevendo'], eu),
  resposta('T03_sessao', ['resumo'], eu),
];
