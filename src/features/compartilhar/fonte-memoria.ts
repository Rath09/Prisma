import { ErroSemPermissao, type AcessoListado, type FonteCompartilhar } from './dados';

// Fonte em memória: para desenvolver sem Supabase (sem `.env.local`), para a página de exemplo e para
// os testes. Nada vai para o banco e o link que ela devolve não abre em lugar nenhum.

export interface OpcoesFonteMemoria {
  /** Acessos que já existem (ex.: um já visto e outro revogado). */
  acessos?: AcessoListado[];
  /** `listarAcessos` rejeita como o banco faz com membro sem autorização. */
  semPermissaoParaListar?: boolean;
  /** `criarAcesso` rejeita como o banco faz com membro sem autorização. */
  semPermissaoParaCriar?: boolean;
  /** `criarAcesso` rejeita com falha técnica. */
  falharAoCriar?: boolean;
  /** `listarAcessos` rejeita com falha técnica. */
  falharAoListar?: boolean;
  /** Hora usada nos acessos novos (padrão: agora). */
  agora?: () => Date;
}

export function criarFonteMemoria(opcoes: OpcoesFonteMemoria = {}) {
  const acessos: AcessoListado[] = [...(opcoes.acessos ?? [])];
  const agora = opcoes.agora ?? (() => new Date());
  let contador = 0;

  const fonte: FonteCompartilhar = {
    async criarAcesso(novo) {
      if (opcoes.semPermissaoParaCriar) throw new ErroSemPermissao();
      if (opcoes.falharAoCriar) throw new Error('falha simulada');
      contador += 1;
      const id = `acesso-${contador}`;
      acessos.unshift({
        id,
        papel: novo.papel,
        rotulo: null,
        secoes: novo.secoes,
        criadoEm: agora().toISOString(),
        expiraEm: novo.expiraEm,
        revogadoEm: null,
        ultimoVistoEm: null,
        vezesVisto: 0,
      });
      return { acessoId: id, token: `token-de-exemplo-${contador}-${'x'.repeat(24)}` };
    },
    async revogarAcesso(acessoId) {
      const a = acessos.find((x) => x.id === acessoId);
      if (!a) throw new ErroSemPermissao('Link não encontrado.');
      if (!a.revogadoEm) a.revogadoEm = agora().toISOString();
    },
    async listarAcessos() {
      if (opcoes.semPermissaoParaListar) throw new ErroSemPermissao();
      if (opcoes.falharAoListar) throw new Error('falha simulada');
      return acessos.map((a) => ({ ...a }));
    },
  };
  return fonte;
}
