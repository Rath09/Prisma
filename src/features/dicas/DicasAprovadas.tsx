import { useId } from 'react';
import type { DicaNaSecao } from './dados';
import { TEXTOS_DICAS, textoDicaDe } from './textos-dicas';
import './dicas.css';

/**
 * As dicas aprovadas de uma seção ("Dica que funcionou"), com quem sugeriu pelo papel. Serve ao
 * convidado e ao dono. Sem dica, não desenha nada. Só texto e forma: sem contagem, meta ou gráfico.
 */
export function DicasAprovadas({ dicas }: { dicas: readonly DicaNaSecao[] }) {
  const tituloId = useId();
  if (dicas.length === 0) return null;
  return (
    <section className="dicas-aprovadas" aria-labelledby={tituloId}>
      <h3 id={tituloId} className="dicas-aprovadas-titulo">
        {dicas.length === 1 ? TEXTOS_DICAS.tituloUma : TEXTOS_DICAS.tituloVarias}
      </h3>
      <ul className="dicas-aprovadas-lista">
        {dicas.map((d, i) => (
          <li key={i} className="dicas-aprovadas-item">
            <p className="dicas-aprovadas-texto">{d.texto}</p>
            <p className="dicas-aprovadas-autor">{textoDicaDe(d.papel)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
