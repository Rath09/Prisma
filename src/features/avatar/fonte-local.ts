import { lerAvatar, type AvatarPerfil } from '../../lib/avatar';
import type { RepositorioPerfil } from '../../lib/repositorio';
import type { DadosAvatar, FonteAvatar } from './dados';

// Fonte da tela de avatar sem banco (sem `.env.local`): o avatar fica no armazenamento do navegador,
// junto do rascunho local. A tela do perfil lê o mesmo lugar por `avatarLocalSalvo`.

const PREFIXO_AVATAR = 'sou-assim:avatar:';
const ID_NOME = 'A03_nome';
const ID_CONDICAO = 'A09_condicao'; // só para sugerir o cordão (D35)

type Armazenamento = Pick<Storage, 'getItem' | 'setItem'>;

function armazenamentoDoNavegador(): Armazenamento | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null; // navegador que bloqueia o armazenamento (aba anônima, por exemplo)
  }
}

/** Avatar que ficou salvo neste navegador para o perfil local, ou `undefined` se nunca escolheu. */
export function avatarLocalSalvo(
  id: string,
  armazenamento: Armazenamento | null = armazenamentoDoNavegador(),
): AvatarPerfil | undefined {
  try {
    const texto = armazenamento?.getItem(PREFIXO_AVATAR + id);
    return texto ? lerAvatar(JSON.parse(texto)) : undefined;
  } catch {
    return undefined;
  }
}

export function criarFonteAvatarLocal(
  repositorio: RepositorioPerfil,
  armazenamento: Armazenamento | null = armazenamentoDoNavegador(),
): FonteAvatar {
  const memoria = new Map<string, AvatarPerfil>();
  return {
    async carregar(id): Promise<DadosAvatar | null> {
      const rascunho = await repositorio.carregar(id);
      if (!rascunho) return null;
      const nome = (rascunho.respostas[ID_NOME]?.texto_outro ?? '').trim() || null;
      return {
        id,
        nome,
        avatar: memoria.get(id) ?? avatarLocalSalvo(id, armazenamento) ?? lerAvatar(null),
        condicoes: rascunho.respostas[ID_CONDICAO]?.valores ?? [],
      };
    },
    async salvar(id, avatar) {
      memoria.set(id, avatar);
      try {
        armazenamento?.setItem(PREFIXO_AVATAR + id, JSON.stringify(avatar));
      } catch {
        // sem armazenamento: vale só nesta aba
      }
    },
  };
}
