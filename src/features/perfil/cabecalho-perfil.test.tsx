// Cabeçalho do perfil com o cordão (D35, S55b). O mesmo componente serve o dono e o convidado.
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { lerAvatar } from '../../lib/avatar';
import { CabecalhoPerfil } from './CabecalhoPerfil';

describe('CabecalhoPerfil e o cordão', () => {
  it('sem cordão: nenhuma legenda e nenhum desenho de cordão', () => {
    render(
      <CabecalhoPerfil
        nome="Theo"
        tituloSemNome="Perfil"
        avatar={{ tipo: 'iniciais', cor: 'azul' }}
      />,
    );
    expect(document.querySelector('.cordao-legenda')).toBeNull();
    expect(document.querySelector('svg.avatar-cordao')).toBeNull();
  });

  it('com cordão: desenho no avatar e legenda escrita perto dele ("Cordão azul: autismo")', () => {
    render(
      <CabecalhoPerfil
        nome="Theo"
        tituloSemNome="Perfil"
        avatar={{ tipo: 'figura', figura: 'trem', cor: 'azul', cordao: 'azul' }}
        contexto="8 anos"
      />,
    );
    expect(screen.getByText('Cordão azul: autismo')).toBeVisible();
    expect(document.querySelector('svg.avatar-cordao')).toHaveAttribute('data-cordao', 'azul');
    // a legenda fica com o nome, no bloco de identidade (o leitor de tela ouve depois do nome)
    expect(
      screen.getByText('Cordão azul: autismo').closest('.apresentacao-identidade'),
    ).not.toBeNull();
  });

  it('o que o convidado recebe da RPC passa pelo lerAvatar: girassol com legenda; inválido, nada', () => {
    const { unmount } = render(
      <CabecalhoPerfil
        nome="Bruno"
        tituloSemNome="Perfil"
        avatar={lerAvatar({ tipo: 'iniciais', cor: 'roxo', cordao: 'girassol' })}
      />,
    );
    expect(screen.getByText('Cordão de girassol: deficiência oculta')).toBeVisible();
    expect(document.querySelectorAll('svg.avatar-cordao [data-flor]').length).toBeGreaterThan(0);
    unmount();

    render(
      <CabecalhoPerfil
        nome="Bruno"
        tituloSemNome="Perfil"
        avatar={lerAvatar({ tipo: 'iniciais', cor: 'roxo', cordao: 'preto' })}
      />,
    );
    expect(document.querySelector('.cordao-legenda')).toBeNull();
  });

  it('a legenda do vermelho diz "comunicação com apoio" (decisão do Fundador)', async () => {
    const { legendaDoCordao } = await import('../avatar/textos-cordao');
    expect(legendaDoCordao('vermelho')).toBe('Cordão vermelho: comunicação com apoio');
  });

  it('"Sou assim" da pessoa sozinha: origem para leitor de tela e nenhum selo vazio no DOM', () => {
    render(
      <CabecalhoPerfil
        nome="Bruno"
        tituloSemNome="Perfil"
        avatar={{ tipo: 'iniciais', cor: 'azul' }}
        souAssim={{ texto: 'Gosto de silêncio', selo: '', nomeGrupo: 'Resposta de Bruno' }}
      />,
    );
    const bloco = screen.getByRole('group', { name: 'Resposta de Bruno' });
    expect(bloco).toHaveTextContent('Gosto de silêncio');
    expect(bloco.querySelector('.selo-perfil')).toBeNull();
  });

  it('"Sou assim" com apoio: o selo visível continua, e a origem inclui o apoio', () => {
    render(
      <CabecalhoPerfil
        nome="Theo"
        tituloSemNome="Perfil"
        avatar={{ tipo: 'iniciais', cor: 'azul' }}
        souAssim={{
          texto: 'Eu gosto de trens',
          selo: 'Com apoio de mãe ou pai',
          nomeGrupo: 'Resposta de Theo. Com apoio de mãe ou pai',
        }}
      />,
    );
    const bloco = screen.getByRole('group', {
      name: 'Resposta de Theo. Com apoio de mãe ou pai',
    });
    expect(bloco.querySelector('.selo-perfil')).toHaveTextContent('Com apoio de mãe ou pai');
  });

  it('as 8 legendas não usam palavra proibida (regra 6)', async () => {
    const { NOME_DO_CORDAO, SIGNIFICADO_DO_CORDAO, TEXTOS_CORDAO } =
      await import('../avatar/textos-cordao');
    const tudo = [
      ...Object.values(NOME_DO_CORDAO),
      ...Object.values(SIGNIFICADO_DO_CORDAO),
      ...Object.values(TEXTOS_CORDAO),
    ].join(' ');
    expect(tudo).not.toMatch(
      /portador|sofre|grau leve|grau severo|birra|comportamento-problema|sintoma|normal|déficit/i,
    );
  });
});
