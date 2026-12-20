// Texto da página /creditos (créditos das figuras e política de privacidade simples).
// Fica num arquivo só para o QA conferir a linguagem de uma vez. Nenhuma palavra da lista
// proibida do CLAUDE.md (regra 6). Frases curtas, uma ideia por parágrafo.

import { APP_NAME, EQUIPE } from '../../app/constantes';

export const URL_ARASAAC = 'https://arasaac.org';
export const URL_LICENCA = 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br';

export const TEXTOS_CREDITOS = {
  titulo: 'Créditos e privacidade',
  abertura: `De onde vêm as figuras do ${APP_NAME} e como cuidamos das suas informações.`,

  mascoteAlt: `Mascote da equipe ${EQUIPE}`,

  figurasTitulo: 'Figuras (pictogramas)',
  figurasIntro:
    'As figuras das respostas são pictogramas do ARASAAC. Ajudam a entender sem depender só da leitura.',
  figurasItens: [
    'Origem: ARASAAC, o Portal Aragonês da Comunicação Aumentativa e Alternativa, do Governo de Aragão (Espanha).',
    'Autor dos pictogramas: Sergio Palao.',
    'Licença: Creative Commons BY-NC-SA 4.0 (atribuição, uso não comercial e compartilhamento pela mesma licença).',
  ],
  figurasUso: `Usamos as figuras como o ARASAAC publica, sem mudar o desenho, no tamanho de 300 pixels. O ${APP_NAME} é educacional, sem fins comerciais.`,
  figurasRegra:
    'Para usar estas figuras em outro lugar: cite o ARASAAC e o autor, sem fins comerciais e com a mesma licença.',
  linkArasaac: 'Conheça o ARASAAC (abre em outra aba)',
  linkLicenca: 'Ler a licença CC BY-NC-SA 4.0 (abre em outra aba)',

  equipeTitulo: 'Quem fez',
  equipe: `O ${APP_NAME} é um projeto da equipe ${EQUIPE}, feito no Hackathon Jovem Programador (SENAC), Desafio 06: inclusão de pessoas com deficiência e neurodivergentes.`,

  privacidadeTitulo: 'Privacidade',
  privacidadeIntro: 'Versão simples, válida enquanto o projeto é um protótipo.',
  privacidadeBlocos: [
    {
      titulo: 'O que guardamos',
      itens: [
        'Suas respostas e preferências (ler, ouvir ou usar figuras).',
        'Com conta: seu e-mail e sua senha. A senha fica protegida e a equipe não consegue ver.',
        'Você pode montar um perfil com conta, ou testar sem conta. O teste some quando você sai.',
      ],
    },
    {
      titulo: 'Quem pode ver',
      itens: [
        'Você e quem você escolher. Você decide quem vê cada parte.',
        'Você pode tirar o acesso de alguém quando quiser.',
        'Quando alguém abre seu perfil, fica registrado o papel do link (por exemplo, professor) e quando abriu.',
      ],
    },
    {
      titulo: 'Condição ou diagnóstico',
      itens: [
        'Dizer a condição é opcional. Ela serve só para adaptar as perguntas.',
        'Ela só aparece no perfil se você marcar que quer mostrar.',
      ],
    },
    {
      titulo: 'Família e crianças',
      itens: [
        'Uma pessoa adulta é a dona do próprio perfil. A família só ajuda com a autorização dela.',
        'Para quem tem menos de 12 anos, um adulto responsável precisa dar o consentimento.',
      ],
    },
    {
      titulo: 'Onde ficam e para que usamos',
      itens: [
        'As informações ficam em servidores nos Estados Unidos, num banco de dados com acesso controlado.',
        'Usamos as informações só para montar e mostrar seu perfil. Não vendemos nem usamos para propaganda.',
        'Nos testes e na demonstração, usamos só dados inventados.',
      ],
    },
  ],
  privacidadeAviso:
    'Este portal não é prontuário e não substitui a avaliação de uma pessoa profissional de saúde.',
  voltar: 'Voltar para o início',
} as const;
