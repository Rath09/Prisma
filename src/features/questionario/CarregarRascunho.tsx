import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import { repositorioPerfil, type RascunhoPerfil } from '../../lib/repositorio';
import { Carregando, Mascote, useCarregando } from '../../ui';
import { QUESTIONARIO } from './dados';
import type { Etapa } from './tela';
import { FluxoQuestionario } from './FluxoQuestionario';
import { Wizard } from './Wizard';

type Estado =
  { tipo: 'carregando' } | { tipo: 'erro' } | { tipo: 'pronto'; rascunho: RascunhoPerfil };

export interface CarregarRascunhoProps {
  /** Use `key={id}`: trocar de perfil recomeça do "carregando". */
  id: string;
  etapa: Etapa;
  aoTerminarAbertura?: () => void;
}

/** Busca o perfil no repositório e abre o wizard; mostra "carregando" e "não encontrado". */
export function CarregarRascunho({ id, etapa, aoTerminarAbertura }: CarregarRascunhoProps) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });

  useEffect(() => {
    let vivo = true;
    repositorioPerfil.carregar(id).then(
      (r) => vivo && setEstado(r ? { tipo: 'pronto', rascunho: r } : { tipo: 'erro' }),
      () => vivo && setEstado({ tipo: 'erro' }),
    );
    return () => {
      vivo = false;
    };
  }, [id]);

  const mostrarCarregando = useCarregando(estado.tipo === 'carregando');

  if (mostrarCarregando || estado.tipo === 'carregando') return <Carregando />;
  if (estado.tipo === 'erro') {
    return (
      <div className="pergunta">
        <div className="mascote-linha">
          <Mascote pose="pensativo" tamanho={96} />
          <div>
            <h1 className="pergunta-titulo">{TEXTOS_INTERFACE.perfilNaoEncontrado}</h1>
            <p className="pergunta-apoio">{TEXTOS_INTERFACE.perfilNaoEncontradoApoio}</p>
          </div>
        </div>
        <div className="pergunta-acoes">
          <Link className="botao botao-principal" to="/perfil/novo">
            {TEXTOS_INTERFACE.comecarNovo}
          </Link>
        </div>
      </div>
    );
  }
  if (etapa === 'questionario') {
    return (
      <FluxoQuestionario
        questionario={QUESTIONARIO}
        rascunho={estado.rascunho}
        repositorio={repositorioPerfil}
      />
    );
  }
  return (
    <Wizard
      questionario={QUESTIONARIO}
      etapa={etapa}
      rascunho={estado.rascunho}
      repositorio={repositorioPerfil}
      aoTerminarAbertura={aoTerminarAbertura}
    />
  );
}
