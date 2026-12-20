// Lista "Meus perfis" (S15d): o avatar da lista é decorativo, então o cordão vai escrito no
// detalhe da linha (legenda), para o leitor de tela e para quem não distingue a cor.
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { MeusPerfisPagina } from './MeusPerfisPagina';

const PERFIS = vi.hoisted(() => [
  {
    id: 'p1',
    nome_exibicao: 'Theo',
    faixa_etaria: 'crianca',
    modo: 'pessoa',
    criado_em: '2026-11-20T12:00:00Z',
    avatar: { tipo: 'iniciais', cor: 'azul', cordao: 'vermelho' },
  },
  {
    id: 'p2',
    nome_exibicao: 'Bruno',
    faixa_etaria: 'adulto',
    modo: 'pessoa',
    criado_em: '2026-11-21T12:00:00Z',
    avatar: { tipo: 'iniciais', cor: 'roxo' },
  },
]);

vi.mock('../../lib/supabase', () => ({
  supabaseConfigurado: true,
  getSupabase: () => ({
    from: () => ({
      select: () => ({ order: () => Promise.resolve({ data: PERFIS, error: null }) }),
    }),
  }),
}));

describe('Meus perfis e o cordão', () => {
  it('o perfil com cordão ganha a legenda escrita; o sem cordão, nenhuma', async () => {
    render(
      <MemoryRouter>
        <MeusPerfisPagina />
      </MemoryRouter>,
    );
    const links = await screen.findAllByRole('link', { name: /Theo|Bruno/ });
    const theo = links.find((l) => l.textContent?.includes('Theo'));
    const bruno = links.find((l) => l.textContent?.includes('Bruno'));
    expect(theo).toHaveTextContent('Cordão vermelho: comunicação com apoio');
    expect(theo).toHaveAccessibleName(/Cordão vermelho: comunicação com apoio/);
    expect(bruno).not.toHaveTextContent('Cordão');
  });

  it('o texto antigo da legenda do vermelho não existe mais', async () => {
    render(
      <MemoryRouter>
        <MeusPerfisPagina />
      </MemoryRouter>,
    );
    await screen.findAllByRole('link', { name: /Theo/ });
    expect(document.body).not.toHaveTextContent('dificuldade de comunicação');
  });
});
