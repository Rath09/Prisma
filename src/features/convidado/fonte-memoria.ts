import { mostrarCondicao, respostasAtuais } from '../../engine/perfil';
import { ID_CONDICAO } from '../../engine/presets';
import {
  VALOR_NAO_SEI,
  VALOR_PULOU,
  type Questionario,
  type RespostaSalva,
} from '../../engine/tipos';
import {
  ErroSugerirDica,
  type CodigoErroDica,
  type DicaDaRpc,
  type FonteConvidado,
  type RespostaDaRpc,
  type RetornoVerPerfil,
  type SecaoDaRpc,
} from './dados';
import { SECAO_ACESSO_CONDICAO } from './montar';

// Fonte em memória, para os testes e para a página de exemplo (dados fictícios: Theo e Bruno).
// Imita o que `ver_perfil` devolve: só as seções liberadas, cada resposta na seção da pergunta, a
// condição só quando o acesso libera `diagnostico`. Nada vai para o banco.

export interface OpcoesFonteMemoriaConvidado {
  questionario: Questionario;
  respostas: RespostaSalva[];
  nome: string | null;
  /** O jsonb do avatar como a RPC o devolveria (padrão: não manda, e a tela usa as iniciais). */
  avatar?: unknown;
  papel: string;
  /** Ids das seções do acesso (`nucleo`, `escola`... `diagnostico`). */
  secoes: string[];
  /** Data de revisão por id de seção do acesso. */
  revisoes?: Record<string, string>;
  /** O link está revogado, vencido ou nunca existiu. */
  inativo?: boolean;
  /** `verPerfil` falha (estado de erro). */
  falhar?: boolean;
  /** `verPerfil` demora tanto (ms): serve para ver o estado "carregando". */
  atrasoMs?: number;
  /** Dicas aprovadas, como a RPC as devolveria. As de seção não liberada nunca saem. */
  dicas?: DicaDaRpc[];
  /** `sugerirDica` recusa com este código do banco; `'falha'` simula erro de rede. */
  erroAoSugerir?: CodigoErroDica | 'falha';
  /** Chamado a cada dica sugerida com sucesso (para o teste conferir o que foi enviado). */
  aoSugerir?: (secaoId: string, texto: string) => void;
}

/** No banco "Não sei" e "Pular" ficam dentro de `valores` (src/lib/repositorio-supabase.ts). */
function valoresNoBanco(r: RespostaSalva): string[] {
  if (r.nao_sei) return [VALOR_NAO_SEI];
  if (r.pulou) return [VALOR_PULOU];
  return r.valores;
}

function paraRpc(r: RespostaSalva): RespostaDaRpc {
  return {
    pergunta_id: r.pergunta_id,
    valores: valoresNoBanco(r),
    texto_outro: r.texto_outro ?? null,
    origem: r.origem,
    ajudante_relacao: r.ajudante_relacao ?? null,
    autor_relacao: null,
    e_acrescimo: r.e_acrescimo ?? false,
    aprovado_pela_pessoa: r.aprovado_pela_pessoa ?? null,
    criado_em: r.criado_em,
  };
}

/** O retorno que a RPC daria para um perfil completo e um acesso com estas seções. */
export function retornoDaRpc(o: OpcoesFonteMemoriaConvidado): RetornoVerPerfil {
  if (o.inativo) return { ativo: false };
  const secaoDe = (id: string) => o.questionario.perguntas.find((p) => p.id === id)?.secao;
  // Regra 4 na leitura, como a RPC: sem "mostrar" em A10, `diagnostico` some mesmo se o acesso o tem.
  const mostrar = mostrarCondicao(respostasAtuais(o.respostas));
  const liberadas = o.secoes.filter((id) => id !== SECAO_ACESSO_CONDICAO || mostrar);
  const secoes: SecaoDaRpc[] = liberadas.map((id) => ({
    secao_id: id,
    revisado_em: o.revisoes?.[id] ?? null,
    respostas: o.respostas
      .filter((r) =>
        id === SECAO_ACESSO_CONDICAO
          ? r.pergunta_id === ID_CONDICAO
          : r.pergunta_id !== ID_CONDICAO && secaoDe(r.pergunta_id) === id,
      )
      .map(paraRpc),
  }));
  const dicas = (o.dicas ?? []).filter((d) => liberadas.includes(d.secao_id));
  return { ativo: true, nome_exibicao: o.nome, avatar: o.avatar, papel: o.papel, secoes, dicas };
}

export function criarFonteMemoriaConvidado(o: OpcoesFonteMemoriaConvidado): FonteConvidado {
  return {
    async verPerfil() {
      if (o.atrasoMs) await new Promise((r) => setTimeout(r, o.atrasoMs));
      if (o.falhar) throw new Error('falha simulada');
      return retornoDaRpc(o);
    },
    async sugerirDica(_token, secaoId, texto) {
      if (o.erroAoSugerir === 'falha') throw new Error('falha simulada');
      if (o.erroAoSugerir) throw new ErroSugerirDica(o.erroAoSugerir);
      o.aoSugerir?.(secaoId, texto);
      return { restantesHoje: 9 };
    },
  };
}
