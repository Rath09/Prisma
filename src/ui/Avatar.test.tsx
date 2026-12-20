import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CORDOES_AVATAR, COR_DO_CORDAO } from '../lib/avatar';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('iniciais: círculo com as letras e rótulo "Avatar de [nome]" para o leitor de tela', () => {
    render(<Avatar avatar={{ tipo: 'iniciais', cor: 'roxo' }} nome="Bruno" />);
    const avatar = screen.getByRole('img', { name: 'Avatar de Bruno' });
    expect(avatar).toHaveTextContent('BR');
    expect(avatar).toHaveAttribute('data-cor', 'roxo');
    expect(avatar.style.getPropertyValue('--avatar-cor')).toBe('#5b3fa0');
  });

  it('figura: pictograma sobre disco branco, imagem sem texto alternativo próprio', () => {
    render(<Avatar avatar={{ tipo: 'figura', figura: 'trem', cor: 'laranja' }} nome="Theo" />);
    const avatar = screen.getByRole('img', { name: 'Avatar de Theo' });
    const figura = avatar.querySelector('img');
    expect(figura).toHaveAttribute('src', '/pictogramas/trem.png');
    expect(figura).toHaveAttribute('alt', '');
    expect(avatar).toHaveTextContent('');
  });

  it('decorativo (nome ao lado): fica fora do leitor de tela', () => {
    render(<Avatar avatar={{ tipo: 'iniciais', cor: 'azul' }} nome="Theo" decorativo />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(document.querySelector('.avatar')).toHaveAttribute('aria-hidden', 'true');
  });

  it('nome sem letra: mostra o pictograma de pessoa em vez de círculo vazio', () => {
    render(<Avatar avatar={{ tipo: 'iniciais', cor: 'azul' }} nome={null} />);
    expect(screen.getByRole('img', { name: 'Avatar' }).querySelector('img')).toHaveAttribute(
      'src',
      '/pictogramas/pessoa.png',
    );
  });

  it('sem cordão: nenhum desenho de cordão (D35)', () => {
    render(<Avatar avatar={{ tipo: 'iniciais', cor: 'azul' }} nome="Theo" />);
    const avatar = screen.getByRole('img', { name: 'Avatar de Theo' });
    expect(avatar.querySelector('svg')).toBeNull();
    expect(avatar).not.toHaveAttribute('data-cordao');
  });

  it.each(CORDOES_AVATAR)('cordão %s: desenha a alça na cor dele, decorativa (D35)', (cordao) => {
    render(<Avatar avatar={{ tipo: 'iniciais', cor: 'verde', cordao }} nome="Bruno" />);
    const avatar = screen.getByRole('img', { name: 'Avatar de Bruno' });
    expect(avatar).toHaveAttribute('data-cordao', cordao);
    const svg = avatar.querySelector('svg.avatar-cordao')!;
    expect(svg).toHaveAttribute('data-cordao', cordao);
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    // a faixa colorida (alça e ponta) usa a cor do cordão; o contorno vem da classe (tema)
    const faixas = [...svg.querySelectorAll('path[stroke]')].filter(
      (p) => p.getAttribute('stroke') === COR_DO_CORDAO[cordao],
    );
    expect(faixas).toHaveLength(2);
    expect(svg.querySelectorAll('.avatar-cordao-contorno').length).toBeGreaterThan(0);
    // flores amarelas só no girassol
    expect(svg.querySelectorAll('[data-flor]').length > 0).toBe(cordao === 'girassol');
    // continua com as iniciais
    expect(avatar).toHaveTextContent('BR');
  });

  it('o tamanho em pixels vira rem (cresce junto com a fonte)', () => {
    render(<Avatar avatar={{ tipo: 'iniciais', cor: 'azul' }} nome="Ana" tamanho={48} />);
    expect(screen.getByRole('img').style.getPropertyValue('--avatar')).toBe('3rem');
  });
});
