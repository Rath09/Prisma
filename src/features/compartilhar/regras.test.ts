import { describe, expect, it } from 'vitest';
import { ID_SECAO_CONDICAO, montarPerfil } from '../../engine/perfil';
import { RESPOSTAS_BRUNO, RESPOSTAS_THEO } from '../../engine/fixtures';
import { QUESTIONARIO } from '../questionario/dados';
import type { AcessoListado } from './dados';
import { PAPEIS } from './dados';
import {
  expiraEmDias,
  linkDoAcesso,
  montarPrevia,
  papelConhecido,
  secaoParaBanco,
  secoesPreMarcadas,
  situacaoDoAcesso,
} from './regras';

const theo = montarPerfil(QUESTIONARIO, RESPOSTAS_THEO);
const bruno = montarPerfil(QUESTIONARIO, RESPOSTAS_BRUNO);

function acesso(parcial: Partial<AcessoListado> = {}): AcessoListado {
  return {
    id: 'a1',
    papel: 'trabalho',
    rotulo: null,
    secoes: ['nucleo'],
    criadoEm: '2026-11-30T12:00:00.000Z',
    expiraEm: '2026-12-07T12:00:00.000Z',
    revogadoEm: null,
    ultimoVistoEm: null,
    vezesVisto: 0,
    ...parcial,
  };
}

describe('secoesPreMarcadas (visibilidade_padrao)', () => {
  it('o Theo tem a seção da condição no perfil, e ela nunca vem marcada para nenhum papel (regra 4)', () => {
    expect(theo.secoes.map((s) => s.id)).toContain(ID_SECAO_CONDICAO);
    for (const papel of PAPEIS) {
      expect(secoesPreMarcadas(theo, papel)).not.toContain(ID_SECAO_CONDICAO);
    }
  });

  it('o núcleo vem marcado para todos os papéis', () => {
    for (const papel of PAPEIS) {
      expect(secoesPreMarcadas(theo, papel)).toContain('nucleo');
      expect(secoesPreMarcadas(bruno, papel)).toContain('nucleo');
    }
  });

  it('"trabalho" marca o núcleo e o trabalho; não marca escola nem saúde nem terapia', () => {
    const marcadas = secoesPreMarcadas(bruno, 'trabalho');
    expect(marcadas).toContain('nucleo');
    expect(marcadas).toContain('trabalho');
    for (const fora of ['escola', 'saude', 'terapia', 'casa']) expect(marcadas).not.toContain(fora);
  });

  it('só marca seções que existem no perfil (sem resposta, a seção nem aparece)', () => {
    const existentes = new Set(bruno.secoes.map((s) => s.id));
    for (const papel of PAPEIS) {
      for (const id of secoesPreMarcadas(bruno, papel)) expect(existentes.has(id)).toBe(true);
    }
  });
});

describe('secaoParaBanco', () => {
  it('a condição da tela é a seção virtual "diagnostico" do banco; as outras seguem iguais', () => {
    expect(secaoParaBanco(ID_SECAO_CONDICAO)).toBe('diagnostico');
    expect(secaoParaBanco('nucleo')).toBe('nucleo');
    expect(secaoParaBanco('opcional_sensivel')).toBe('opcional_sensivel');
  });
});

describe('montarPrevia', () => {
  it('traz só as seções escolhidas, na ordem do perfil', () => {
    const previa = montarPrevia(bruno, new Set(['trabalho', 'nucleo']), QUESTIONARIO);
    const ordemDoPerfil = bruno.secoes
      .map((s) => s.id)
      .filter((id) => id === 'nucleo' || id === 'trabalho');
    expect(previa.map((s) => s.id)).toEqual(ordemDoPerfil);
  });

  it('não inclui o nome (pergunta da abertura): o convidado vê o nome no título, não numa seção', () => {
    const previa = montarPrevia(bruno, new Set(['nucleo']), QUESTIONARIO);
    const itens = previa.flatMap((s) => s.itens.map((i) => i.pergunta_id));
    expect(itens).not.toContain('A03_nome');
    expect(itens.length).toBeGreaterThan(0);
  });

  it('sem seção escolhida, a prévia é vazia; a condição só entra se foi escolhida', () => {
    expect(montarPrevia(theo, new Set(), QUESTIONARIO)).toEqual([]);
    const sem = montarPrevia(theo, new Set(['nucleo']), QUESTIONARIO);
    expect(sem.map((s) => s.id)).not.toContain(ID_SECAO_CONDICAO);
    const com = montarPrevia(theo, new Set(['nucleo', ID_SECAO_CONDICAO]), QUESTIONARIO);
    expect(com.map((s) => s.id)).toContain(ID_SECAO_CONDICAO);
  });
});

describe('validade, link e situação', () => {
  it('expiraEmDias soma 7 ou 30 dias exatos', () => {
    const agora = new Date('2026-11-30T12:00:00.000Z');
    expect(expiraEmDias(7, agora)).toBe('2026-12-07T12:00:00.000Z');
    expect(expiraEmDias(30, agora)).toBe('2026-12-30T12:00:00.000Z');
  });

  it('linkDoAcesso monta /v/<token> sem barra repetida', () => {
    expect(linkDoAcesso('abc-DEF_123', 'https://site.test')).toBe(
      'https://site.test/v/abc-DEF_123',
    );
    expect(linkDoAcesso('abc', 'https://site.test/')).toBe('https://site.test/v/abc');
  });

  it('situação: ativo, revogado (vale mais que expirado) e expirado', () => {
    const agora = new Date('2026-12-01T00:00:00.000Z');
    expect(situacaoDoAcesso(acesso(), agora)).toBe('ativo');
    expect(situacaoDoAcesso(acesso({ expiraEm: '2026-11-30T23:00:00.000Z' }), agora)).toBe(
      'expirado',
    );
    expect(
      situacaoDoAcesso(
        acesso({ revogadoEm: '2026-11-30T13:00:00.000Z', expiraEm: '2026-11-30T23:00:00.000Z' }),
        agora,
      ),
    ).toBe('revogado');
  });

  it('papelConhecido aceita os 7 papéis do banco e nada além', () => {
    for (const p of PAPEIS) expect(papelConhecido(p)).toBe(p);
    expect(papelConhecido('dono')).toBeNull();
  });
});
