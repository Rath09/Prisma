import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Link, useParams } from 'react-router';
import { PreferenciasApresentacao } from '../../app/PreferenciasApresentacao';
import { usePreferencias } from '../../app/preferencias';
import { SessaoContexto } from '../../app/sessao';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import { respostasAtuais } from '../../engine/perfil';
import { Carregando, Mascote, useCarregando } from '../../ui';
import type { DadosPerfilDono, FontePerfilDono } from '../perfil/dados';
import { fontePerfilDono } from '../perfil/fonte';
import { TEXTOS_PERFIL } from '../perfil/textos-perfil';
import {
  MAX_FRASE,
  criarCartao,
  lerCartoesProprios,
  limparFrase,
  salvarCartoesProprios,
  type CartaoProprio,
} from './cartoes-proprios';
import { FiguraFrase } from './FiguraFrase';
import { FraseTelaCheia } from './FraseTelaCheia';
import { pictogramaDaFrase } from './pictogramas-comunicar';
import { FRASES_PRONTAS, TEXTOS_COMUNICAR } from './textos-comunicar';
import './comunicar.css';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'erro' }
  | { tipo: 'nao-encontrado' }
  | { tipo: 'pronto'; dados: DadosPerfilDono };

export interface ComunicarPaginaProps {
  /** De onde vem o perfil (só o dono o recebe). Padrão: a fonte do app; testes passam a deles. */
  fonte?: FontePerfilDono;
}

/**
 * /perfil/:id/comunicar — "Comunicar agora" (D34): cartões grandes com frases prontas e as da
 * pessoa, para mostrar em tela cheia quando falar fica difícil. Só o dono chega aqui: a fonte do
 * perfil só devolve o perfil a quem é dono (RLS); para os outros a tela diz "não encontrado".
 */
export function ComunicarPagina({ fonte = fontePerfilDono }: ComunicarPaginaProps) {
  const { id = '' } = useParams();
  // key: trocar de perfil recomeça do "carregando" (e relê os cartões daquele perfil).
  return <CarregarComunicar key={id} id={id} fonte={fonte} />;
}

function CarregarComunicar({ id, fonte }: { id: string; fonte: FontePerfilDono }) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);
  const mostrarCarregando = useCarregando(estado.tipo === 'carregando');
  useTituloDaPagina(tituloDaPagina(TEXTOS_COMUNICAR.titulo));

  useEffect(() => {
    let vivo = true;
    fonte.carregar(id).then(
      (dados) => vivo && setEstado(dados ? { tipo: 'pronto', dados } : { tipo: 'nao-encontrado' }),
      () => vivo && setEstado({ tipo: 'erro' }),
    );
    return () => {
      vivo = false;
    };
  }, [id, fonte, tentativa]);

  if (mostrarCarregando || estado.tipo === 'carregando') return <Carregando />;
  if (estado.tipo === 'nao-encontrado') {
    return (
      <div className="comunicar-pagina">
        <div className="mascote-linha">
          <Mascote pose="pensativo" tamanho={96} />
          <div>
            <h1>{TEXTOS_INTERFACE.perfilNaoEncontrado}</h1>
            <p>{TEXTOS_INTERFACE.perfilNaoEncontradoApoio}</p>
          </div>
        </div>
        <Link className="botao botao-principal" to="/perfis">
          {TEXTOS_INTERFACE.voltar}
        </Link>
      </div>
    );
  }
  if (estado.tipo === 'erro') {
    return (
      <div className="comunicar-pagina">
        <div className="mascote-linha">
          <Mascote pose="pensativo" tamanho={96} />
          <div>
            <h1>{TEXTOS_PERFIL.erroTitulo}</h1>
            <p role="alert">{TEXTOS_PERFIL.erroTexto}</p>
          </div>
        </div>
        <button
          type="button"
          className="botao botao-principal"
          onClick={() => {
            setEstado({ tipo: 'carregando' });
            setTentativa((n) => n + 1);
          }}
        >
          {TEXTOS_PERFIL.tentarDeNovo}
        </button>
      </div>
    );
  }
  return <ComPreferencias id={id} dados={estado.dados} />;
}

/** Liga os modos da pessoa (figuras, fonte grande) como no perfil dela. */
function ComPreferencias({ id, dados }: { id: string; dados: DadosPerfilDono }) {
  const respostas = useMemo(() => respostasAtuais(dados.respostas), [dados.respostas]);
  return (
    <PreferenciasApresentacao respostas={respostas} presetLiberado>
      <Comunicar id={id} />
    </PreferenciasApresentacao>
  );
}

interface FraseAberta {
  texto: string;
  pictograma?: string;
}

function Comunicar({ id }: { id: string }) {
  const { prefs } = usePreferencias();
  // Sem provedor (testes, exemplos), a sessão é `null`: os cartões valem como de conta.
  const sessao = useContext(SessaoContexto);
  // Pictograma só no modo figuras (A11 "figuras" ou o preset); nos outros a frase escrita basta.
  const comFiguras = prefs.modoLeitura === 'figuras' && prefs.pictogramas !== 'nenhuma';

  const [cartoes, setCartoes] = useState<CartaoProprio[]>(() => lerCartoesProprios(id));
  const [aberta, setAberta] = useState<FraseAberta | null>(null);
  const quemAbriu = useRef<HTMLElement | null>(null);

  const [formAberto, setFormAberto] = useState(false);
  const [frase, setFrase] = useState('');
  const [avisoVazio, setAvisoVazio] = useState(false);
  const [apagando, setApagando] = useState<string | null>(null);
  // Para onde o foco vai depois do próximo desenho (cartão novo, botão "Criar cartão"...). Quem
  // marca sempre muda um estado junto, então o desenho seguinte vem e o efeito abaixo foca.
  const focarDepois = useRef<string | null>(null);
  const focarDepoisEm = (alvo: string) => {
    focarDepois.current = alvo;
  };

  const campo = useRef<HTMLInputElement>(null);
  const formTituloId = useId();
  const dicaId = useId();
  const avisoId = useId();
  const campoId = useId();
  const idNovo = 'comunicar-novo';

  useEffect(() => {
    const alvo = focarDepois.current;
    if (!alvo) return;
    focarDepois.current = null;
    document.getElementById(alvo)?.focus();
  });

  function abrir(frase: FraseAberta, botao: HTMLElement) {
    quemAbriu.current = botao;
    setAberta(frase);
  }

  const fechar = useCallback(() => {
    setAberta(null);
    // O foco volta ao cartão que abriu a tela cheia.
    quemAbriu.current?.focus();
  }, []);

  function guardar(lista: CartaoProprio[]) {
    setCartoes(lista);
    // Se o aparelho não deixa guardar, o cartão vale até sair da tela; nada quebra.
    salvarCartoesProprios(id, lista, sessao?.anonimo === true);
  }

  function abrirForm() {
    setFormAberto(true);
    setAvisoVazio(false);
    focarDepoisEm(campoId);
  }

  function cancelarForm() {
    setFormAberto(false);
    setFrase('');
    setAvisoVazio(false);
    focarDepoisEm(idNovo);
  }

  function adicionar(e: FormEvent) {
    e.preventDefault();
    const texto = limparFrase(frase);
    if (texto === '') {
      setAvisoVazio(true);
      campo.current?.focus();
      return;
    }
    const novo = criarCartao(texto);
    guardar([...cartoes, novo]);
    setFormAberto(false);
    setFrase('');
    setAvisoVazio(false);
    focarDepoisEm(idCartao(novo.id));
  }

  function apagar(cartaoId: string) {
    guardar(cartoes.filter((c) => c.id !== cartaoId));
    setApagando(null);
    focarDepoisEm(idNovo);
  }

  return (
    <div className="comunicar-pagina">
      <header className="comunicar-topo">
        <h1 className="comunicar-titulo">{TEXTOS_COMUNICAR.titulo}</h1>
        <p className="comunicar-subtitulo">{TEXTOS_COMUNICAR.subtitulo}</p>
        {!formAberto && (
          <button
            type="button"
            id={idNovo}
            className="botao botao-principal comunicar-novo"
            onClick={abrirForm}
          >
            <svg
              aria-hidden="true"
              focusable="false"
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            {TEXTOS_COMUNICAR.novoCartao}
          </button>
        )}
      </header>

      {formAberto && (
        <form
          className="comunicar-form"
          aria-labelledby={formTituloId}
          noValidate
          onSubmit={adicionar}
        >
          <h2 id={formTituloId} className="comunicar-form-titulo">
            {TEXTOS_COMUNICAR.formTitulo}
          </h2>
          <div className="comunicar-campo">
            <label className="comunicar-campo-rotulo" htmlFor={campoId}>
              {TEXTOS_COMUNICAR.campoFrase}
            </label>
            <span id={dicaId} className="comunicar-form-dica">
              {TEXTOS_COMUNICAR.campoFraseDica}
            </span>
            <input
              id={campoId}
              ref={campo}
              className="comunicar-campo-entrada"
              type="text"
              value={frase}
              maxLength={MAX_FRASE}
              autoComplete="off"
              aria-describedby={avisoVazio ? `${dicaId} ${avisoId}` : dicaId}
              aria-invalid={avisoVazio || undefined}
              onChange={(e) => {
                setFrase(e.target.value);
                if (avisoVazio) setAvisoVazio(false);
              }}
            />
            {avisoVazio && (
              <p id={avisoId} className="comunicar-erro" role="alert">
                {TEXTOS_COMUNICAR.avisoVazio}
              </p>
            )}
          </div>
          <div className="comunicar-form-botoes">
            <button type="submit" className="botao botao-principal">
              {TEXTOS_COMUNICAR.adicionar}
            </button>
            <button type="button" className="botao botao-secundario" onClick={cancelarForm}>
              {TEXTOS_COMUNICAR.cancelar}
            </button>
          </div>
        </form>
      )}

      <ul className="comunicar-grade">
        {FRASES_PRONTAS.map((f) => {
          const pictograma = comFiguras ? pictogramaDaFrase(f.id) : undefined;
          return (
            <li key={f.id} className="comunicar-item" data-frase={f.id}>
              <button
                type="button"
                className="comunicar-cartao"
                aria-haspopup="dialog"
                onClick={(e) => abrir({ texto: f.texto, pictograma }, e.currentTarget)}
              >
                {pictograma && <FiguraFrase className="comunicar-cartao-figura" src={pictograma} />}
                <span className="comunicar-cartao-texto">{f.texto}</span>
              </button>
            </li>
          );
        })}
        {cartoes.map((c) => (
          <li key={c.id} className="comunicar-item comunicar-item-proprio" data-cartao={c.id}>
            <button
              type="button"
              id={idCartao(c.id)}
              className="comunicar-cartao comunicar-cartao-proprio"
              aria-haspopup="dialog"
              onClick={(e) => abrir({ texto: c.texto }, e.currentTarget)}
            >
              <span className="comunicar-cartao-texto">{c.texto}</span>
            </button>
            {apagando === c.id ? (
              <ConfirmarApagar
                aoApagar={() => apagar(c.id)}
                aoCancelar={() => {
                  setApagando(null);
                  focarDepoisEm(idApagar(c.id));
                }}
              />
            ) : (
              <button
                type="button"
                id={idApagar(c.id)}
                className="botao botao-secundario botao-menor comunicar-apagar"
                aria-label={`${TEXTOS_COMUNICAR.apagarCartao}: ${c.texto}`}
                onClick={() => setApagando(c.id)}
              >
                {TEXTOS_COMUNICAR.apagarCartao}
              </button>
            )}
          </li>
        ))}
      </ul>

      <p className="comunicar-rodape">{TEXTOS_COMUNICAR.rodape}</p>

      <Link className="botao botao-secundario botao-menor" to={`/perfil/${id}`}>
        {TEXTOS_INTERFACE.voltar}
      </Link>

      {aberta && (
        <FraseTelaCheia texto={aberta.texto} pictograma={aberta.pictograma} aoFechar={fechar} />
      )}
    </div>
  );
}

function idCartao(cartaoId: string): string {
  return `comunicar-cartao-${cartaoId}`;
}

function idApagar(cartaoId: string): string {
  return `comunicar-apagar-${cartaoId}`;
}

/** Pergunta "Apagar este cartão?" no próprio cartão, com o foco nela (não há desfazer). */
function ConfirmarApagar({
  aoApagar,
  aoCancelar,
}: {
  aoApagar: () => void;
  aoCancelar: () => void;
}) {
  const perguntaId = useId();
  const pergunta = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    pergunta.current?.focus();
  }, []);
  return (
    <div className="comunicar-confirmar" role="group" aria-labelledby={perguntaId}>
      <p id={perguntaId} ref={pergunta} tabIndex={-1} className="comunicar-confirmar-pergunta">
        {TEXTOS_COMUNICAR.confirmarApagar}
      </p>
      <div className="comunicar-confirmar-botoes">
        <button type="button" className="botao botao-secundario botao-menor" onClick={aoApagar}>
          {TEXTOS_COMUNICAR.apagarCartao}
        </button>
        <button type="button" className="botao botao-principal botao-menor" onClick={aoCancelar}>
          {TEXTOS_COMUNICAR.cancelar}
        </button>
      </div>
    </div>
  );
}
