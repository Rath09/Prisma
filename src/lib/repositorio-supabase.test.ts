import { describe, expect, it } from 'vitest';
import { traduzirErroAuth } from '../app/sessao';
import type { Respostas } from '../engine/tipos';
import {
  dadosDoPerfil,
  origemDasRespostas,
  respostaDoBanco,
  valoresParaBanco,
} from './repositorio-supabase';

const agora = new Date('2026-12-01T12:00:00Z');
const v = (...valores: string[]) => ({ valores });
const nome = (texto: string) => ({ valores: [], texto_outro: texto });

describe('respostas <-> banco', () => {
  it('"Não sei" e "Pular" viram os valores especiais e voltam iguais', () => {
    expect(valoresParaBanco({ valores: [], nao_sei: true })).toEqual(['_nao_sei']);
    expect(valoresParaBanco({ valores: [], pulou: true })).toEqual(['_pulou']);
    expect(respostaDoBanco(['_nao_sei'], null)).toEqual({ valores: [], nao_sei: true });
    expect(respostaDoBanco(['_pulou'], null)).toEqual({ valores: [], pulou: true });
    expect(respostaDoBanco(['a', 'b'], 'texto')).toEqual({
      valores: ['a', 'b'],
      texto_outro: 'texto',
    });
    expect(respostaDoBanco(null, null)).toEqual({ valores: [] });
  });
});

describe('dadosDoPerfil (argumentos de criar_perfil)', () => {
  it('adulto respondendo por si: perfil próprio, origem "eu"', () => {
    const r: Respostas = {
      A01_quem_responde: v('eu'),
      A03_nome: nome('Bruno'),
      A04_faixa: v('adulto'),
      A09_condicao: v('tdah', 'prefiro_nao_dizer'),
      A10_mostrar_condicao: v('mostrar'),
    };
    expect(dadosDoPerfil(r, agora)).toMatchObject({
      nome_exibicao: 'Bruno',
      faixa_etaria: '18mais',
      modo: 'pessoa',
      origem: 'eu',
      ajudante_relacao: null,
      condicoes: ['tdah'],
      mostrar_condicao: true,
    });
  });

  it('criança com a mãe: família autorizada, consentimento de A05 e relação de A02', () => {
    const r: Respostas = {
      A01_quem_responde: v('familia'),
      A02_relacao_ajudante: v('mae_pai'),
      A03_nome: nome('Theo'),
      A04_faixa: v('crianca'),
      A05_consentimento: v('autorizo'),
    };
    const d = dadosDoPerfil(r, agora);
    expect(d).toMatchObject({
      faixa_etaria: 'ate11',
      modo: 'familia_autorizada',
      relacao: 'mae_pai',
      consentimento_em: agora.toISOString(),
      origem: 'familia',
      ajudante_relacao: 'mae_pai',
      mostrar_condicao: false,
    });
  });

  it('adulto com a família: só autorizado se A06 = sim e há o meio (regra 1)', () => {
    const base: Respostas = {
      A01_quem_responde: v('familia'),
      A02_relacao_ajudante: v('irmao'),
      A03_nome: nome('Ana'),
      A04_faixa: v('adulto'),
    };
    const sim = dadosDoPerfil(
      { ...base, A06_concordancia_adulto: v('sim'), A06a_meio_autorizacao: v('caa', 'gesto') },
      agora,
    );
    expect(sim.modo).toBe('familia_autorizada');
    expect(sim.autorizacao_meio).toEqual(['caa', 'gesto']);

    const outro = dadosDoPerfil(
      {
        ...base,
        A06_concordancia_adulto: v('sim'),
        A06a_meio_autorizacao: { valores: [], texto_outro: 'piscando' },
      },
      agora,
    );
    expect(outro.autorizacao_meio).toEqual(['outro']);

    for (const a06 of ['nao_consegue', 'nao_perguntado']) {
      const d = dadosDoPerfil({ ...base, A06_concordancia_adulto: v(a06) }, agora);
      expect(d.modo).toBe('familia_sem_autorizacao');
      expect(d.autorizacao_meio).toBeUndefined();
    }
    // Sem resposta nenhuma em A06 também não compartilha.
    expect(dadosDoPerfil(base, agora).modo).toBe('familia_sem_autorizacao');
    // Sim, mas sem meio registrado: o banco também recusaria; fica sem autorização.
    expect(dadosDoPerfil({ ...base, A06_concordancia_adulto: v('sim') }, agora).modo).toBe(
      'familia_sem_autorizacao',
    );
  });

  it('adolescente com a família: gestor autorizado; sozinho: dono', () => {
    const fam = dadosDoPerfil(
      { A01_quem_responde: v('familia'), A04_faixa: v('adolescente'), A03_nome: nome('Lia') },
      agora,
    );
    expect(fam).toMatchObject({ faixa_etaria: '12a17', modo: 'familia_autorizada' });
    const so = dadosDoPerfil({ A01_quem_responde: v('eu'), A04_faixa: v('adolescente') }, agora);
    expect(so.modo).toBe('pessoa');
  });

  it('idade ou nome em branco: valores seguros', () => {
    const d = dadosDoPerfil({ A04_faixa: { valores: [], nao_sei: true } }, agora);
    expect(d).toMatchObject({ faixa_etaria: '18mais', nome_exibicao: 'Perfil sem nome' });
    expect(dadosDoPerfil({ A03_nome: nome('x'.repeat(100)) }, agora).nome_exibicao).toHaveLength(
      80,
    );
  });
});

describe('origemDasRespostas (regra 3)', () => {
  it('quem não é dono nunca grava "eu"', () => {
    expect(origemDasRespostas({ A01_quem_responde: v('eu') }, true)).toBe('eu');
    expect(origemDasRespostas({ A01_quem_responde: v('eu') }, false)).toBe('eu_com_ajuda');
    expect(origemDasRespostas({ A01_quem_responde: v('familia') }, false)).toBe('familia');
    expect(origemDasRespostas({ A01_quem_responde: v('eu_com_ajuda') }, true)).toBe('eu_com_ajuda');
    expect(origemDasRespostas({}, true)).toBe('eu');
  });
});

describe('traduzirErroAuth', () => {
  it('mensagens claras em português', () => {
    expect(traduzirErroAuth({ code: 'invalid_credentials' })).toMatch(/E-mail ou senha/);
    expect(traduzirErroAuth({ code: 'user_already_exists' })).toMatch(/Já existe uma conta/);
    expect(traduzirErroAuth({ code: 'weak_password' })).toMatch(/pelo menos 8/);
    expect(traduzirErroAuth({ code: 'email_address_invalid' })).toMatch(/e-mail/);
    expect(traduzirErroAuth({ status: 429 })).toMatch(/Muitas tentativas/);
    expect(traduzirErroAuth({ message: 'Failed to fetch' })).toMatch(/conexão/);
    expect(traduzirErroAuth({})).toMatch(/Tente de novo/);
  });
});
