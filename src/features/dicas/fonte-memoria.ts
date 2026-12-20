import { ErroSemPermissao } from '../compartilhar/dados';
import type { DicaListada, FonteDicas } from './dados';

// Fonte em memória, para os testes, para a página de exemplo e para o app sem `.env.local`.
// Nada vai para o banco. Dados só fictícios (Theo e Bruno).

export interface OpcoesFonteDicasMemoria {
  dicas?: DicaListada[];
  /** `listar` recusa como o banco faz para quem não pode gerir o perfil (42501). */
  semPermissao?: boolean;
  /** `listar` falha (estado de erro). */
  falharAoListar?: boolean;
  /** `decidir` falha. */
  falharAoDecidir?: boolean;
  /** `decidir` recusa como o banco faz (42501). */
  semPermissaoAoDecidir?: boolean;
}

export function criarFonteDicasMemoria(o: OpcoesFonteDicasMemoria = {}): FonteDicas {
  const dicas = new Map((o.dicas ?? []).map((d) => [d.id, d]));
  return {
    async listar() {
      if (o.semPermissao) throw new ErroSemPermissao();
      if (o.falharAoListar) throw new Error('falha simulada');
      return [...dicas.values()].sort((a, b) => Date.parse(b.criadoEm) - Date.parse(a.criadoEm));
    },
    async decidir(dicaId, aprovar) {
      if (o.semPermissaoAoDecidir) throw new ErroSemPermissao();
      if (o.falharAoDecidir) throw new Error('falha simulada');
      const dica = dicas.get(dicaId);
      if (!dica) throw new ErroSemPermissao();
      const status = aprovar ? 'aprovada' : 'rejeitada';
      dicas.set(dicaId, { ...dica, status });
      return status;
    },
  };
}
