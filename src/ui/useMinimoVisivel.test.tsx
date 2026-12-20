import { act, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Carregando } from './Carregando';
import { useMinimoVisivel } from './useMinimoVisivel';

describe('useMinimoVisivel', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('termina em 100 ms: continua visível até 2000 ms', () => {
    const { result, rerender } = renderHook(({ ativo }) => useMinimoVisivel(ativo, 2000), {
      initialProps: { ativo: true },
    });
    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(100);
    });
    rerender({ ativo: false });
    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1899);
    });
    expect(result.current).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(false);
  });

  it('termina em 3000 ms: some na hora', () => {
    const { result, rerender } = renderHook(({ ativo }) => useMinimoVisivel(ativo, 2000), {
      initialProps: { ativo: true },
    });
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current).toBe(true); // ainda carregando: segue visível
    rerender({ ativo: false });
    expect(result.current).toBe(false);
  });

  it('nunca ativo: nunca aparece', () => {
    const { result } = renderHook(() => useMinimoVisivel(false, 2000));
    expect(result.current).toBe(false);
  });

  it('ativo de novo depois de sumir: conta mais 2 s', () => {
    const { result, rerender } = renderHook(({ ativo }) => useMinimoVisivel(ativo, 2000), {
      initialProps: { ativo: true },
    });
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    rerender({ ativo: false });
    expect(result.current).toBe(false);

    rerender({ ativo: true });
    rerender({ ativo: false });
    expect(result.current).toBe(true);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current).toBe(false);
  });
});

describe('Carregando', () => {
  it('mostra o texto de carregando como status e o esquilo só como enfeite', () => {
    const { container } = render(<Carregando />);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando...');
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('src', '/marca/mascote-relaxando.webp');
  });
});
