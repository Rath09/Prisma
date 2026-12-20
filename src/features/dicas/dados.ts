import { ID_SECAO_CONDICAO } from '../../engine/perfil';
import { SECAO_DIAGNOSTICO_NO_BANCO } from '../compartilhar/dados';

// O que a tela de dicas do dono e o perfil precisam saber das "dicas que funcionaram" (regra 10).
// A tela só conhece esta interface: com o Supabase configurado ela é servida por fonte-supabase.ts
// (RPCs `listar_dicas` e `decidir_dica`, migração 0006); sem ele, por fonte-memoria.ts.

export type StatusDica = 'pendente' | 'aprovada' | 'rejeitada';

export interface DicaListada {
  id: string;
  /** Id da seção como o banco guarda (`diagnostico` para a condição). */
  secaoId: string;
  texto: string;
  status: StatusDica;
  /** Papel do link que sugeriu; `null` se o link foi apagado. */
  papel: string | null;
  /** ISO 8601. */
  criadoEm: string;
}

/** Uma dica já aprovada, do jeito que a seção do perfil a mostra. */
export interface DicaNaSecao {
  texto: string;
  papel: string | null;
}

export interface FonteDicas {
  /** Todas as dicas do perfil, das mais novas às mais antigas. Rejeita com `ErroSemPermissao` (42501). */
  listar(perfilId: string): Promise<DicaListada[]>;
  /** Aprova ou recusa (ou tira do perfil, se já estava aprovada). Devolve o novo estado. */
  decidir(dicaId: string, aprovar: boolean): Promise<StatusDica>;
}

/** Id da seção no motor (e na tela) para o id da seção no banco. */
export function secaoDaTela(secaoNoBanco: string): string {
  return secaoNoBanco === SECAO_DIAGNOSTICO_NO_BANCO ? ID_SECAO_CONDICAO : secaoNoBanco;
}

/** As dicas aprovadas agrupadas pelo id da seção da tela, na ordem em que chegaram. */
export function aprovadasPorSecao(dicas: readonly DicaListada[]): Record<string, DicaNaSecao[]> {
  const porSecao: Record<string, DicaNaSecao[]> = {};
  const antigasPrimeiro = dicas
    .filter((d) => d.status === 'aprovada')
    .sort((a, b) => Date.parse(a.criadoEm) - Date.parse(b.criadoEm));
  for (const d of antigasPrimeiro) {
    (porSecao[secaoDaTela(d.secaoId)] ??= []).push({ texto: d.texto, papel: d.papel });
  }
  return porSecao;
}
