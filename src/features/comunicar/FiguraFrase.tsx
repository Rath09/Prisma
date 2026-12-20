import { useState } from 'react';

/** Pictograma decorativo da frase (alt vazio: a frase escrita diz tudo). Se não carregar, some. */
export function FiguraFrase({ src, className }: { src: string; className: string }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return null;
  return <img className={className} src={src} alt="" onError={() => setFalhou(true)} />;
}
