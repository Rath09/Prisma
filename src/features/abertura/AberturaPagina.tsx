import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { repositorioPerfil } from '../../lib/repositorio';
import { Carregando } from '../../ui';
import { CarregarRascunho } from '../questionario/CarregarRascunho';
import { TEXTOS_CRIAR_PERFIL as T } from '../entrar/textos';

type Fim = 'nao' | 'criando' | 'erro';

/**
 * /perfil/novo: abertura (camadas 0–2). Cria o rascunho na primeira visita e põe o id na URL
 * (`?rascunho=<id>`), para recarregar a página voltar na mesma pergunta. No fim da abertura o
 * repositório cria o perfil de verdade (no Supabase, `criar_perfil`) e a rota segue com o id novo.
 */
export function AberturaPagina() {
  const [params, setParams] = useSearchParams();
  const navegar = useNavigate();
  const id = params.get('rascunho');
  const [fim, setFim] = useState<Fim>('nao');
  // StrictMode roda o efeito duas vezes em desenvolvimento: a ref evita criar dois perfis.
  const criando = useRef(false);

  useEffect(() => {
    if (id || criando.current) return;
    criando.current = true;
    repositorioPerfil.criar().then((novo) => setParams({ rascunho: novo }, { replace: true }));
  }, [id, setParams]);

  function concluir(rascunho: string) {
    setFim('criando');
    repositorioPerfil.concluirAbertura(rascunho).then(
      (definitivo) => navegar(`/perfil/${definitivo}/questionario`, { replace: true }),
      (erro: unknown) => {
        // A mensagem do banco é técnica ("permission denied..."): vai para o console, não para a tela.
        console.error('concluirAbertura', erro);
        setFim('erro');
      },
    );
  }

  if (!id) return <Carregando />;
  if (fim === 'criando') {
    return (
      <div className="pergunta">
        <p className="pergunta-salvo" role="status">
          {T.criando}
        </p>
      </div>
    );
  }
  if (fim === 'erro') {
    return (
      <div className="pergunta">
        <h1 className="pergunta-titulo">{T.erroTitulo}</h1>
        <p className="pergunta-apoio" role="alert">
          {T.erroApoio}
        </p>
        <div className="pergunta-acoes">
          <button type="button" className="botao botao-secundario" onClick={() => setFim('nao')}>
            <span aria-hidden="true">←</span> {T.voltar}
          </button>
          <button type="button" className="botao botao-principal" onClick={() => concluir(id)}>
            {T.tentarDeNovo}
          </button>
        </div>
      </div>
    );
  }
  return (
    <CarregarRascunho key={id} id={id} etapa="abertura" aoTerminarAbertura={() => concluir(id)} />
  );
}
