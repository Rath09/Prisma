import { describe, expect, it } from 'vitest';
import { BUSCA_ARASAAC_FRASES, FRASES_PRONTAS, TEXTOS_COMUNICAR } from './textos-comunicar';

// Lista da regra 6 do CLAUDE.md, mais termos do "Evitar" do glossário (pesquisa-psicologia.md).
const PROIBIDAS =
  /portador|sofre de|grau|birra|comportamento-problema|sintoma|normal|chilique|surto|déficit|incapaz/i;

const todosOsTextos = [...Object.values(TEXTOS_COMUNICAR), ...FRASES_PRONTAS.map((f) => f.texto)];

describe('textos do Comunicar agora', () => {
  it('nenhum texto tem palavra proibida (regra 6)', () => {
    for (const t of todosOsTextos) expect(t).not.toMatch(PROIBIDAS);
  });

  it('tem as 6 frases prontas, com ids únicos e texto preenchido', () => {
    expect(FRASES_PRONTAS).toHaveLength(6);
    const ids = FRASES_PRONTAS.map((f) => f.id);
    expect(new Set(ids).size).toBe(6);
    for (const f of FRASES_PRONTAS) expect(f.texto.trim()).not.toBe('');
  });

  it('frases curtas (até 8 palavras) e sem flexão "(a)"', () => {
    for (const f of FRASES_PRONTAS) {
      expect(f.texto.split(/\s+/).length).toBeLessThanOrEqual(8);
      expect(f.texto).not.toContain('(a)');
    }
  });

  it('toda frase tem termo de busca ARASAAC', () => {
    for (const f of FRASES_PRONTAS) expect(BUSCA_ARASAAC_FRASES[f.id]).toBeTruthy();
  });

  it('todos os textos da tela são strings preenchidas', () => {
    for (const t of Object.values(TEXTOS_COMUNICAR)) {
      expect(typeof t).toBe('string');
      expect(t.trim()).not.toBe('');
    }
  });
});
