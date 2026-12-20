import { RESPOSTAS_BRUNO, RESPOSTAS_THEO } from '../../engine/fixtures';
import type { RespostaSalva } from '../../engine/tipos';
import type { DadosPerfilDono, FontePerfilDono } from './dados';

// Fonte com os perfis fictícios Theo (8 anos, com a mãe) e Bruno (24 anos): para a página de exemplo,
// para as capturas e para os testes. Dados só fictícios (regra 11).

export const ID_THEO = 'fixture-theo';
export const ID_BRUNO = 'fixture-bruno';

export interface OpcoesFonteFixtures {
  /** Troca as respostas de um perfil (ex.: o Theo com A10 = "só adaptar"). */
  respostas?: Partial<Record<typeof ID_THEO | typeof ID_BRUNO, RespostaSalva[]>>;
  /** Faz `carregar` falhar (estado de erro). */
  falharAoCarregar?: boolean;
  /** Faz `aprovar` falhar. */
  falharAoAprovar?: boolean;
  /** Data devolvida por `aprovar` (padrão: agora). */
  aprovadoEm?: string;
}

export function criarFonteFixtures(opcoes: OpcoesFonteFixtures = {}): FontePerfilDono {
  const aprovados = new Map<string, string>();
  return {
    async carregar(id): Promise<DadosPerfilDono | null> {
      if (opcoes.falharAoCarregar) throw new Error('falha simulada');
      if (id !== ID_THEO && id !== ID_BRUNO) return null;
      return {
        id,
        respostas: opcoes.respostas?.[id] ?? (id === ID_THEO ? RESPOSTAS_THEO : RESPOSTAS_BRUNO),
        aprovadoEm: aprovados.get(id) ?? null,
        modo: id === ID_THEO ? 'familia_autorizada' : 'pessoa',
        avatar:
          id === ID_THEO
            ? { tipo: 'figura', figura: 'trem', cor: 'azul' }
            : { tipo: 'iniciais', cor: 'roxo' },
      };
    },
    async aprovar(id) {
      if (opcoes.falharAoAprovar) throw new Error('falha simulada');
      const aprovadoEm = opcoes.aprovadoEm ?? new Date().toISOString();
      aprovados.set(id, aprovadoEm);
      return { aprovadoEm };
    },
  };
}
