import { describe, expect, it } from 'vitest';
import questionario from './questionario-perfil.json';

// Teste de fumaça da Fase 0: garante que o Vitest roda e que o JSON das perguntas
// carrega. Os testes de verdade do motor entram na Fase 1 (src/engine/).
describe('questionario-perfil.json', () => {
  it('carrega seções e perguntas', () => {
    expect(questionario.secoes.length).toBeGreaterThan(0);
    expect(questionario.perguntas.length).toBeGreaterThan(0);
  });

  it('toda pergunta aponta para uma seção que existe', () => {
    const idsSecoes = new Set(questionario.secoes.map((s) => s.id));
    const semSecao = questionario.perguntas.filter((p) => !idsSecoes.has(p.secao));
    expect(semSecao.map((p) => p.id)).toEqual([]);
  });
});
