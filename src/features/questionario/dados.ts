import bruto from '../../data/questionario-perfil.json';
import { carregarQuestionario } from '../../engine/carregar';

/** O questionário que as telas usam (texto de pergunta só vem daqui). */
export const QUESTIONARIO = carregarQuestionario(bruto);
