import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { apagarCartoesAnonimos } from '../features/comunicar/cartoes-proprios';
import { apagarRascunhosLocais } from '../lib/repositorio';
import { getSupabase, supabaseConfigurado } from '../lib/supabase';
import { SessaoContexto, traduzirErroAuth, type Sessao } from './sessao';

interface Usuario {
  id: string | null;
  email: string | null;
  anonimo: boolean;
}

/** Quem a sessão do Supabase diz que é (conta com e-mail ou teste sem conta). */
function usuarioDaSessao(
  sessao: { user: { id?: string; email?: string | null; is_anonymous?: boolean } } | null,
): Usuario | null {
  if (!sessao) return null;
  return {
    id: sessao.user.id || null,
    email: sessao.user.email || null,
    anonimo: sessao.user.is_anonymous === true,
  };
}

/** Guarda quem está logado e avisa as telas quando entra ou sai. */
export function SessaoProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(supabaseConfigurado);
  const [usuario, setUsuario] = useState<Usuario | null>(null);

  useEffect(() => {
    if (!supabaseConfigurado) return;
    const auth = getSupabase().auth;
    let vivo = true;
    auth.getSession().then(({ data }) => {
      if (!vivo) return;
      setUsuario(usuarioDaSessao(data.session));
      setCarregando(false);
    });
    // Sem chamar o Supabase aqui dentro (a documentação pede só atualizar o estado).
    const { data } = auth.onAuthStateChange((_evento, sessao) => {
      setUsuario(usuarioDaSessao(sessao));
      setCarregando(false);
    });
    return () => {
      vivo = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const valor = useMemo<Sessao>(
    () => ({
      carregando,
      email: usuario?.email ?? null,
      logado: usuario !== null,
      anonimo: usuario?.anonimo ?? false,
      usuarioId: usuario?.id ?? null,
      async entrar(emailDigitado, senha) {
        const { error } = await getSupabase().auth.signInWithPassword({
          email: emailDigitado.trim(),
          password: senha,
        });
        if (error) throw new Error(traduzirErroAuth(error));
      },
      async entrarSemConta() {
        const { error } = await getSupabase().auth.signInAnonymously();
        if (error) throw new Error(traduzirErroAuth(error));
      },
      async criarConta(emailDigitado, senha) {
        const { data, error } = await getSupabase().auth.signUp({
          email: emailDigitado.trim(),
          password: senha,
        });
        if (error) throw new Error(traduzirErroAuth(error));
        // Com "Confirm email" ligado não vem sessão: a conta existe, mas ainda não entra.
        if (!data.session) throw new Error(traduzirErroAuth({ code: 'email_not_confirmed' }));
      },
      async sair() {
        // Quem chama navega só depois desta promessa terminar: navegar antes do signOut acabar
        // deixa a sessão viva (achado da S14b). Se o servidor falhar, limpa ao menos neste aparelho.
        const eraAnonimo = usuario?.anonimo === true;
        const { error } = await getSupabase().auth.signOut();
        if (error) await getSupabase().auth.signOut({ scope: 'local' });
        // O nome digitado na abertura não fica no aparelho de quem saiu.
        apagarRascunhosLocais();
        // Teste sem conta (D20): sair apaga o teste, inclusive os cartões de "Comunicar agora".
        // Quem tem conta mantém os cartões no aparelho (D34).
        if (eraAnonimo) apagarCartoesAnonimos();
      },
    }),
    [carregando, usuario],
  );

  return <SessaoContexto.Provider value={valor}>{children}</SessaoContexto.Provider>;
}
