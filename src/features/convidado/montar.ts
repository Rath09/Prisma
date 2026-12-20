import {
  ID_MOSTRAR_CONDICAO,
  ID_NOME,
  ID_SECAO_CONDICAO,
  VALOR_MOSTRAR_CONDICAO,
  montarPerfil,
  type SecaoPerfil as SecaoMontada,
} from '../../engine/perfil';
import { VALOR_NAO_SEI, type Questionario, type RespostaSalva } from '../../engine/tipos';
import { lerAvatar, type AvatarPerfil } from '../../lib/avatar';
import { aprovadasPorSecao, type DicaNaSecao } from '../dicas/dados';
import type { RetornoVerPerfil, SecaoDaRpc } from './dados';

// Do retorno de `ver_perfil` para as seções que `SecaoPerfil` desenha. Função pura: reaproveita o
// motor (`montarPerfil`), então os selos de origem, a voz da família e a regra 3 são os mesmos da
// tela do dono. O que o convidado não recebe é reconstruído aqui:
//  - o nome vem de `nome_exibicao` (a pergunta de nome fica em outra seção, que a RPC não manda);
//  - as perguntas que ligam as seções (A07, A08, X00, A10) também não vêm: a gente refaz a "resposta"
//    só para as seções que o acesso libera, lendo `ligada_por` do questionário (nada fixo aqui).

/** Id da seção do acesso para a condição; no motor ela se chama `condicao`. */
export const SECAO_ACESSO_CONDICAO = 'diagnostico';

const INICIO = '1970-01-01T00:00:00.000Z';

export interface PerfilDoConvidado {
  nome: string | null;
  /** Avatar já validado: o que a RPC mandou, ou o padrão (iniciais sobre azul). */
  avatar: AvatarPerfil;
  papel: string;
  /** Seções liberadas que têm o que mostrar, na ordem do questionário. */
  secoes: SecaoMontada[];
  /** Data de revisão (ISO 8601) por id de seção do motor. */
  revisoes: Record<string, string>;
  /** A mais recente das revisões, ou `null` se nenhuma seção foi revisada. */
  ultimaRevisao: string | null;
  /** Dicas aprovadas por id de seção do motor, das mais antigas às mais novas. */
  dicas: Record<string, DicaNaSecao[]>;
}

/** Id da seção no motor para o id da seção do acesso. */
function idNoMotor(secaoAcesso: string): string {
  return secaoAcesso === SECAO_ACESSO_CONDICAO ? ID_SECAO_CONDICAO : secaoAcesso;
}

function linhasDe(secao: SecaoDaRpc): RespostaSalva[] {
  return secao.respostas.map((r) => {
    const valores = r.valores ?? [];
    return {
      pergunta_id: r.pergunta_id,
      valores,
      texto_outro: r.texto_outro,
      nao_sei: valores.includes(VALOR_NAO_SEI),
      origem: r.origem,
      ajudante_relacao: r.ajudante_relacao ?? r.autor_relacao,
      e_acrescimo: r.e_acrescimo === true,
      aprovado_pela_pessoa: r.aprovado_pela_pessoa,
      criado_em: r.criado_em,
    };
  });
}

/** "Respostas" que ligam as seções liberadas, para o motor não escondê-las. */
function respostasDeLigacao(q: Questionario, liberadas: Set<string>): RespostaSalva[] {
  const porCampo = new Map<string, string[]>();
  for (const s of q.secoes) {
    if (!s.ligada_por || !liberadas.has(idNoMotor(s.id))) continue;
    const [campo, valor] = s.ligada_por.split('=');
    if (campo && valor) porCampo.set(campo, [...(porCampo.get(campo) ?? []), valor]);
  }
  // A condição (diagnostico) só chega aqui se a pessoa deixou mostrar: a RPC já filtrou (regra 4).
  if (liberadas.has(ID_SECAO_CONDICAO)) porCampo.set(ID_MOSTRAR_CONDICAO, [VALOR_MOSTRAR_CONDICAO]);
  return [...porCampo].map(([pergunta_id, valores]) => ({
    pergunta_id,
    valores,
    origem: 'eu' as const,
    criado_em: INICIO,
  }));
}

/** `null` quando o link não está ativo (a tela mostra "Este link não está mais ativo"). */
export function montarPerfilDoConvidado(
  q: Questionario,
  retorno: RetornoVerPerfil,
): PerfilDoConvidado | null {
  if (!retorno.ativo) return null;

  const nome = (retorno.nome_exibicao ?? '').trim() || null;
  const liberadas = new Set(retorno.secoes.map((s) => idNoMotor(s.secao_id)));

  const salvas: RespostaSalva[] = [
    ...retorno.secoes.flatMap(linhasDe),
    ...respostasDeLigacao(q, liberadas),
  ];
  if (nome) {
    salvas.push({
      pergunta_id: ID_NOME,
      valores: [],
      texto_outro: nome,
      origem: 'eu',
      criado_em: INICIO,
    });
  }

  const montado = montarPerfil(q, salvas);
  // O nome já é o título da tela: o item "nome" do motor sai, e a seção que ficar vazia sai junto.
  // Seção que o acesso não libera (ex.: o núcleo, onde o motor põe o nome) também não entra.
  const secoes = montado.secoes
    .filter((s) => liberadas.has(s.id))
    .map((s) => ({ ...s, itens: s.itens.filter((i) => i.pergunta_id !== ID_NOME) }))
    .filter((s) => s.itens.length > 0);

  const revisoes: Record<string, string> = {};
  for (const s of retorno.secoes) {
    if (s.revisado_em) revisoes[idNoMotor(s.secao_id)] = s.revisado_em;
  }
  const datas = secoes
    .map((s) => revisoes[s.id])
    .filter((d): d is string => d !== undefined && !Number.isNaN(Date.parse(d)));
  const ultimaRevisao =
    datas.length === 0 ? null : datas.reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a));

  // `ver_perfil` só manda dicas aprovadas de seções liberadas; aqui só se agrupam por seção da tela.
  const dicas = aprovadasPorSecao(
    (retorno.dicas ?? [])
      .filter((d) => typeof d.texto === 'string' && d.texto.trim() !== '')
      .map((d) => ({
        id: '',
        secaoId: d.secao_id,
        texto: d.texto,
        status: 'aprovada' as const,
        papel: d.papel ?? null,
        criadoEm: d.criado_em,
      })),
  );

  return {
    nome,
    avatar: lerAvatar(retorno.avatar),
    papel: retorno.papel,
    secoes,
    revisoes,
    ultimaRevisao,
    dicas,
  };
}
