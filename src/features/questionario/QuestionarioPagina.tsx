import { useParams } from 'react-router';
import { CarregarRascunho } from './CarregarRascunho';

/** /perfil/:id/questionario: núcleo e contextos, no mesmo wizard da abertura. */
export function QuestionarioPagina() {
  const { id = '' } = useParams();
  return <CarregarRascunho key={id} id={id} etapa="questionario" />;
}
