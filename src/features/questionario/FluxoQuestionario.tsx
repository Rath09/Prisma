import { useState } from 'react';
import { destinoAoAbrir } from '../../engine/blocos';
import type { RascunhoPerfil, RepositorioPerfil } from '../../lib/repositorio';
import type { Questionario } from '../../engine/tipos';
import { HubBlocos } from './HubBlocos';
import { Wizard, type EstadoAoSair } from './Wizard';

type Vista =
  { tipo: 'hub' } | { tipo: 'bloco'; bloco: string; perguntaInicialId: string | null; vez: number };

export interface FluxoQuestionarioProps {
  questionario: Questionario;
  rascunho: RascunhoPerfil;
  repositorio: RepositorioPerfil;
}

/**
 * Depois da abertura (D28): o essencial, a tela "Seu perfil já está pronto" e os blocos opcionais.
 * Guarda as respostas entre uma tela e outra (o wizard devolve o estado ao sair), então voltar à
 * lista de blocos não precisa reler o banco. Quem decide onde abrir é `destinoAoAbrir` (motor).
 */
export function FluxoQuestionario({
  questionario: q,
  rascunho,
  repositorio,
}: FluxoQuestionarioProps) {
  const [dados, setDados] = useState({
    respostas: rascunho.respostas,
    perguntaAtual: rascunho.perguntaAtual,
    adaptacao: rascunho.adaptacao,
  });
  const [vista, setVista] = useState<Vista>(() => {
    const destino = destinoAoAbrir(q, rascunho.respostas, rascunho.perguntaAtual);
    return destino.tipo === 'hub'
      ? { tipo: 'hub' }
      : { tipo: 'bloco', bloco: destino.bloco, perguntaInicialId: destino.perguntaId, vez: 0 };
  });

  function guardar(estado: EstadoAoSair) {
    setDados({
      respostas: estado.respostas,
      perguntaAtual: estado.perguntaAtual,
      adaptacao: estado.adaptacao,
    });
    setVista({ tipo: 'hub' });
  }

  if (vista.tipo === 'hub') {
    return (
      <HubBlocos
        questionario={q}
        respostas={dados.respostas}
        perfilId={rascunho.id}
        aoAbrir={(bloco) =>
          setVista((v) => ({
            tipo: 'bloco',
            bloco,
            perguntaInicialId: null,
            vez: (v.tipo === 'bloco' ? v.vez : 0) + 1,
          }))
        }
      />
    );
  }
  return (
    <Wizard
      key={`${vista.bloco}-${vista.vez}`}
      questionario={q}
      etapa="questionario"
      rascunho={{ ...rascunho, ...dados }}
      repositorio={repositorio}
      bloco={vista.bloco}
      perguntaInicialId={vista.perguntaInicialId}
      aoTerminarBloco={guardar}
      aoVoltarAoHub={guardar}
    />
  );
}
