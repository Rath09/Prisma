import { useEffect, useState } from 'react';

/**
 * Mantém algo visível por pelo menos `minimoMs` desde que `ativo` ficou verdadeiro, mesmo que
 * `ativo` volte a falso antes. Passou do mínimo, some na hora. Serve ao "carregando": a tela não
 * pisca quando a resposta chega rápido demais (pedido do Fundador: no mínimo 2 s).
 */
export function useMinimoVisivel(ativo: boolean, minimoMs = 2000): boolean {
  const visivel = useMinimoCronometrado(ativo, minimoMs);
  return minimoMs > 0 ? visivel : ativo;
}

/**
 * Tempo mínimo do "carregando" de tela inteira (pedido do Fundador). Nos testes é 0: eles esperam a
 * tela pronta e não devem pagar 2 s em cada um; o hook em si é testado com 2000 explícito.
 */
export const MINIMO_CARREGANDO_MS = import.meta.env.MODE === 'test' ? 0 : 2000;

/** Atalho das telas: `if (useCarregando(estado.tipo === 'carregando')) return <Carregando />;` */
export function useCarregando(carregando: boolean): boolean {
  return useMinimoVisivel(carregando, MINIMO_CARREGANDO_MS);
}

function useMinimoCronometrado(ativo: boolean, minimoMs: number): boolean {
  // `cumprido`: o tempo mínimo deste ciclo já passou. Sem ciclo ativo, não há o que esperar.
  const [cumprido, setCumprido] = useState(!ativo);
  const [ciclo, setCiclo] = useState(0);
  const [anterior, setAnterior] = useState(ativo);

  // Novo ciclo (ativo voltou a ser verdadeiro): reinicia a contagem. Ajuste durante o render,
  // para a primeira pintura do ciclo já sair visível.
  if (ativo !== anterior) {
    setAnterior(ativo);
    if (ativo) {
      setCumprido(false);
      setCiclo((c) => c + 1);
    }
  }

  // O cronômetro depende só do ciclo: `ativo` virar falso não o cancela.
  useEffect(() => {
    const t = setTimeout(() => setCumprido(true), minimoMs);
    return () => clearTimeout(t);
  }, [ciclo, minimoMs]);

  return ativo || !cumprido;
}
