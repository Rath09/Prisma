import { createContext, useContext } from 'react';

// Sessão de login (Supabase Auth, e-mail e senha). O provedor mora em SessaoProvider.tsx.

export interface Sessao {
  /** `true` até o Supabase dizer se há alguém logado (evita piscar a tela de entrar). */
  carregando: boolean;
  /** `null` para quem não entrou e também para quem está testando sem conta. */
  email: string | null;
  /** Entrou com conta ou está testando sem conta. */
  logado: boolean;
  /** Está testando sem conta (login anônimo, D20): se sair, o teste some. */
  anonimo: boolean;
  /** Id de quem está logado (`null` sem sessão); usado para saber de quem é o que ficou no aparelho. */
  usuarioId?: string | null;
  entrar(email: string, senha: string): Promise<void>;
  /** "Testar sem criar conta": login anônimo. Lança `Error` com mensagem pronta para a tela. */
  entrarSemConta(): Promise<void>;
  criarConta(email: string, senha: string): Promise<void>;
  sair(): Promise<void>;
}

export const SessaoContexto = createContext<Sessao | null>(null);

export function useSessao(): Sessao {
  const s = useContext(SessaoContexto);
  if (!s) throw new Error('useSessao precisa estar dentro de <SessaoProvider>.');
  return s;
}

export const TAMANHO_MINIMO_SENHA = 8;

export const TEXTO_TESTE_INDISPONIVEL =
  'O teste sem conta ainda não está disponível. Use seu e-mail e senha.';

/** O que o Supabase devolve em caso de erro (só o que usamos). */
export interface ErroAuth {
  code?: string;
  status?: number;
  message?: string;
}

/** Mensagens claras, em português e sem culpar a pessoa. */
export function traduzirErroAuth(erro: ErroAuth): string {
  const codigo = erro.code ?? '';
  const msg = (erro.message ?? '').toLowerCase();
  if (codigo === 'anonymous_provider_disabled' || msg.includes('anonymous sign-ins are disabled')) {
    return TEXTO_TESTE_INDISPONIVEL;
  }
  if (codigo === 'invalid_credentials' || msg.includes('invalid login credentials')) {
    return 'E-mail ou senha não conferem. Confira e tente de novo.';
  }
  if (codigo === 'user_already_exists' || msg.includes('already registered')) {
    return 'Já existe uma conta com este e-mail. Use "Entrar".';
  }
  if (codigo === 'weak_password' || msg.includes('password should be')) {
    return `A senha precisa ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`;
  }
  if (
    codigo === 'email_address_invalid' ||
    msg.includes('invalid format') ||
    msg.includes('is invalid')
  ) {
    return 'Este e-mail não parece certo. Confira se não falta nada.';
  }
  if (codigo === 'email_not_confirmed') {
    return 'Falta confirmar o e-mail. Veja a caixa de entrada.';
  }
  if (erro.status === 429 || codigo.includes('rate_limit') || msg.includes('rate limit')) {
    return 'Muitas tentativas seguidas. Espere um pouco e tente de novo.';
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Sem conexão com o servidor. Confira a internet e tente de novo.';
  }
  return 'Não deu certo agora. Tente de novo em instantes.';
}
