import type { AvatarPerfil } from '../../lib/avatar';
import { SemPermissaoAvatar, type DadosAvatar, type FonteAvatar } from './dados';

// Fonte em memória com Theo e Bruno (dados só fictícios, regra 11): para os testes e as capturas.

export const ID_THEO = 'fixture-theo';
export const ID_BRUNO = 'fixture-bruno';

export interface OpcoesFonteAvatarFixtures {
  /** Faz `carregar` falhar (estado de erro). */
  falharAoCarregar?: boolean;
  /** Faz `salvar` falhar como falha qualquer (rede, banco). */
  falharAoSalvar?: boolean;
  /** Faz `salvar` falhar como o banco que recusa (42501). */
  semPermissao?: boolean;
  /** Condições de A09 no lugar das dos seeds (para testar a sugestão do cordão). */
  condicoes?: string[];
  /** Avatar inicial do Theo no lugar do padrão (ex.: já com cordão). */
  avatarTheo?: AvatarPerfil;
}

export function criarFonteAvatarFixtures(opcoes: OpcoesFonteAvatarFixtures = {}) {
  const avatares = new Map<string, AvatarPerfil>([
    [ID_THEO, opcoes.avatarTheo ?? { tipo: 'figura', figura: 'trem', cor: 'azul' }],
    [ID_BRUNO, { tipo: 'iniciais', cor: 'roxo' }],
  ]);
  const salvamentos: { id: string; avatar: AvatarPerfil }[] = [];
  const fonte: FonteAvatar = {
    async carregar(id): Promise<DadosAvatar | null> {
      if (opcoes.falharAoCarregar) throw new Error('falha simulada');
      const avatar = avatares.get(id);
      if (!avatar) return null;
      // Condições de A09 como nos seeds: Theo autismo; Bruno TDAH e dislexia (duas = girassol).
      const theo = id === ID_THEO;
      return {
        id,
        nome: theo ? 'Theo' : 'Bruno',
        avatar,
        condicoes: opcoes.condicoes ?? (theo ? ['autismo'] : ['tdah', 'dislexia']),
      };
    },
    async salvar(id, avatar) {
      if (opcoes.semPermissao) throw new SemPermissaoAvatar();
      if (opcoes.falharAoSalvar) throw new Error('falha simulada');
      avatares.set(id, avatar);
      salvamentos.push({ id, avatar });
    },
  };
  return { fonte, salvamentos };
}
