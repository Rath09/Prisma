import type { Origem, RespostaSalva, Respostas } from '../../engine/tipos';
import type { RepositorioPerfil } from '../../lib/repositorio';
import { avatarLocalSalvo } from '../avatar/fonte-local';
import type { DadosPerfilDono, FontePerfilDono } from './dados';

// Fonte da tela do perfil sem banco (sem `.env.local`); com o Supabase a tela usa fonte-supabase.ts.
// O repositório local guarda uma resposta por pergunta, sem autoria: aqui a autoria é deduzida de
// A01 ("quem está respondendo") e A02 (relação), para que o selo da regra 3 saia certo mesmo assim.

const ID_QUEM_RESPONDE = 'A01_quem_responde';
const ID_RELACAO = 'A02_relacao_ajudante';
const PREFIXO_APROVADO = 'sou-assim:perfil-aprovado:';

/** Origem de tudo o que foi respondido numa sessão local, a partir de A01. */
export function origemDeA01(respostas: Respostas): Origem {
  const valor = respostas[ID_QUEM_RESPONDE]?.valores[0];
  return valor === 'eu_com_ajuda' || valor === 'familia' ? valor : 'eu';
}

/** Converte as respostas do repositório local (uma por pergunta) em `RespostaSalva[]`. */
export function respostasParaSalvas(respostas: Respostas, criadoEm: string): RespostaSalva[] {
  const origem = origemDeA01(respostas);
  const relacao = origem === 'eu' ? null : (respostas[ID_RELACAO]?.valores[0] ?? null);
  const salvas: RespostaSalva[] = [];
  for (const [perguntaId, r] of Object.entries(respostas)) {
    if (!r) continue;
    salvas.push({
      pergunta_id: perguntaId,
      valores: r.valores,
      texto_outro: r.texto_outro ?? null,
      nao_sei: r.nao_sei,
      pulou: r.pulou,
      origem,
      ajudante_relacao: relacao,
      e_acrescimo: false,
      criado_em: criadoEm,
    });
  }
  return salvas;
}

type Armazenamento = Pick<Storage, 'getItem' | 'setItem'>;

function armazenamentoDoNavegador(): Armazenamento | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null; // navegador que bloqueia o armazenamento (aba anônima, por exemplo)
  }
}

export function criarFonteLocal(
  repositorio: RepositorioPerfil,
  armazenamento: Armazenamento | null = armazenamentoDoNavegador(),
): FontePerfilDono {
  const memoria = new Map<string, string>();
  const ler = (id: string): string | null =>
    memoria.get(id) ?? armazenamento?.getItem(PREFIXO_APROVADO + id) ?? null;

  return {
    async carregar(id): Promise<DadosPerfilDono | null> {
      const rascunho = await repositorio.carregar(id);
      if (!rascunho) return null;
      return {
        id,
        respostas: respostasParaSalvas(rascunho.respostas, rascunho.atualizadoEm),
        aprovadoEm: ler(id),
        modo: 'pessoa',
        avatar: avatarLocalSalvo(id),
      };
    },
    async aprovar(id) {
      const aprovadoEm = new Date().toISOString();
      memoria.set(id, aprovadoEm);
      try {
        armazenamento?.setItem(PREFIXO_APROVADO + id, aprovadoEm);
      } catch {
        // sem armazenamento: vale só nesta aba
      }
      return { aprovadoEm };
    },
  };
}
