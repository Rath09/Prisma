import { useId } from 'react';
import type { GrupoDeBolhas } from './cabecalho';
import './perfil.css';

export interface BolhasAjudaProps {
  /** Título do bloco ("O que me ajuda", "Evite"...): vem das tabelas de texto, nunca fixo aqui. */
  titulo: string;
  grupos: GrupoDeBolhas[];
  /** Pictograma decorativo ao lado do título (caminho em /pictogramas/). */
  icone?: string;
  /** Marca o bloco para teste e para CSS (`data-secao`). */
  bloco?: string;
}

/**
 * Um bloco de bolhas (direção B, D25; generalizado na S49): pictograma num círculo e o rótulo ao
 * lado, quebrando linha sem rolagem lateral. Cada grupo traz o selo de quem disse (regra 3): a
 * família nunca aparece misturada com a pessoa, e a borda tracejada repete a forma da resposta da
 * família. Texto livre vira bolha sem pictograma. Sem grupo nenhum, não desenha nada.
 */
export function BolhasAjuda({ titulo, grupos, icone, bloco }: BolhasAjudaProps) {
  const tituloId = useId();
  if (grupos.length === 0) return null;

  return (
    <section className="ajuda-bloco" aria-labelledby={tituloId} data-secao={bloco}>
      <h2 id={tituloId} className="ajuda-titulo">
        {icone && (
          <span className="ajuda-titulo-icone" aria-hidden="true">
            <img src={icone} alt="" />
          </span>
        )}
        {titulo}
      </h2>
      {grupos.map((grupo) => (
        <div
          key={`${grupo.origem}|${grupo.selo}`}
          className="ajuda-grupo"
          role="group"
          aria-label={grupo.nomeGrupo}
          data-origem={grupo.origem}
        >
          {grupo.selo && <p className="selo-perfil">{grupo.selo}</p>}
          <ul className="bolhas">
            {grupo.bolhas.map((b) => (
              <li key={b.chave} className="bolha" data-livre={b.livre ? 'true' : undefined}>
                {b.figura && (
                  <span className="bolha-figura" aria-hidden="true">
                    <img src={b.figura} alt="" />
                  </span>
                )}
                <span className="bolha-rotulo">{b.rotulo}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
