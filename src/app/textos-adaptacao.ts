// Textos da barra de adaptação da tela (S52, D34). Separado de `textos-barra.ts`, que é da barra de
// navegação de baixo. Rótulos curtos, no jeito de quem fala com a pessoa.

export const TEXTOS_ADAPTACAO = {
  /** Nome da região e texto do botão que abre a barra no celular. */
  nome: 'Adaptar tela',
  grupoTamanho: 'Tamanho do texto',
  menos: 'A-',
  menosLeitor: ', diminuir o texto',
  mais: 'A+',
  maisLeitor: ', aumentar o texto',
  tamanho: {
    normal: 'Texto padrão',
    grande: 'Texto grande',
    maior: 'Texto maior',
  },
  contraste: 'Contraste alto',
  dislexia: 'Fonte para dislexia',
  umAjuste: '1 ajuste',
  ajustes: (n: number) => `${n} ajustes`,
} as const;
