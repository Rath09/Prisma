// Tipos dos componentes de src/ui. Texto já escolhido pelo app (ler/curto/família/infantil):
// o componente só mostra, não sabe de questionário.

export interface OpcaoUi {
  valor: string;
  rotulo: string;
  /** Caminho do pictograma (ex.: /pictogramas/ruido.png). Se a imagem não existir, a figura some. */
  pictograma?: string;
  /** Em grupo de múltipla escolha, marcar esta opção desmarca as outras (e vice-versa). */
  exclusiva?: boolean;
}
