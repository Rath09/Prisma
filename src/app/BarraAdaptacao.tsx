import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import {
  TAMANHOS,
  aplicarAdaptacaoTela,
  contarAjustes,
  gravarAdaptacaoTela,
  lerAdaptacaoTela,
  tamanhoEfetivo,
  type AdaptacaoTela,
} from './adaptacao-tela';
import { TEXTOS_ADAPTACAO } from './textos-adaptacao';
import './barra-adaptacao.css';

/** Vê o `data-fonte` da raiz (o preset do questionário) para o indicador não mentir antes da escolha. */
function assinarFontePreset(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-fonte'],
  });
  return () => observador.disconnect();
}
const lerFontePreset = () => document.documentElement.getAttribute('data-fonte');
const fontePresetNoServidor = () => null;

function Visto() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

interface LigaProps {
  texto: string;
  ligado: boolean;
  aoAlternar: () => void;
}

/** Botão liga/desliga: `aria-pressed`, caixa com visto e texto em negrito (não é só cor). */
function Liga({ texto, ligado, aoAlternar }: LigaProps) {
  return (
    <button
      type="button"
      className="botao botao-secundario botao-menor adaptar-liga"
      aria-pressed={ligado}
      onClick={aoAlternar}
    >
      <span className="adaptar-caixa" aria-hidden="true">
        <Visto />
      </span>
      <span>{texto}</span>
    </button>
  );
}

/**
 * Barra de adaptação da tela (D34): A- / A+ (3 tamanhos), contraste alto e fonte para dislexia, em
 * todas as telas (inclusive `/v/:token`). Fica antes do cabeçalho, sem grudar na tela. No celular
 * vem recolhida num botão "Adaptar tela". A escolha vai para a raiz e para o aparelho, e vence o
 * preset do questionário (`data-tamanho` vem depois de `data-fonte` no CSS).
 */
export function BarraAdaptacao() {
  const [estado, setEstado] = useState<AdaptacaoTela>(lerAdaptacaoTela);
  const [aberta, setAberta] = useState(false);
  const idControles = useId();
  const botaoAbrir = useRef<HTMLButtonElement>(null);
  const secao = useRef<HTMLElement>(null);
  const fontePreset = useSyncExternalStore(
    assinarFontePreset,
    lerFontePreset,
    fontePresetNoServidor,
  );

  // Esc fecha o painel aberto (celular) e devolve o foco ao botão "Adaptar tela", se o foco está nele.
  useEffect(() => {
    if (!aberta) return;
    function aoTeclar(e: KeyboardEvent) {
      if (e.key !== 'Escape' || !secao.current?.contains(document.activeElement)) return;
      setAberta(false);
      botaoAbrir.current?.focus();
    }
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [aberta]);

  // Garante os atributos mesmo se o módulo não os pôs antes (testes, troca de aba com outra escolha).
  useEffect(() => {
    aplicarAdaptacaoTela(estado);
  }, [estado]);

  const atual = tamanhoEfetivo(estado, fontePreset);
  const indice = TAMANHOS.indexOf(atual);
  const ajustes = contarAjustes(estado, atual);

  function mudar(novo: AdaptacaoTela) {
    setEstado(novo);
    aplicarAdaptacaoTela(novo);
    gravarAdaptacaoTela(novo);
  }

  function passo(delta: -1 | 1) {
    const alvo = TAMANHOS[indice + delta];
    if (!alvo) return; // nos extremos o botão só avisa (aria-disabled)
    mudar({ ...estado, tamanho: alvo });
  }

  return (
    <section
      className="barra-adaptacao"
      aria-label={TEXTOS_ADAPTACAO.nome}
      data-aberta={aberta ? 'sim' : 'nao'}
      ref={secao}
    >
      <div className="barra-adaptacao-conteudo">
        {/* Só no celular (CSS). Ao lado do texto, quantos ajustes estão ligados. */}
        <button
          type="button"
          ref={botaoAbrir}
          className="botao botao-secundario botao-menor adaptar-abrir"
          aria-expanded={aberta}
          aria-controls={idControles}
          onClick={() => setAberta((v) => !v)}
        >
          <span>{TEXTOS_ADAPTACAO.nome}</span>
          {/* O espaço não aparece (flex), mas separa as duas partes no nome lido pelo leitor de tela. */}{' '}
          {ajustes > 0 && (
            <span className="adaptar-abrir-estado">
              {ajustes === 1 ? TEXTOS_ADAPTACAO.umAjuste : TEXTOS_ADAPTACAO.ajustes(ajustes)}
            </span>
          )}
          <svg
            className="adaptar-seta"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        <div className="adaptar-controles" id={idControles}>
          <div className="adaptar-tamanho" role="group" aria-label={TEXTOS_ADAPTACAO.grupoTamanho}>
            <button
              type="button"
              className="botao botao-secundario botao-menor adaptar-passo"
              aria-disabled={indice === 0}
              onClick={() => passo(-1)}
            >
              {TEXTOS_ADAPTACAO.menos}
              <span className="so-leitor">{TEXTOS_ADAPTACAO.menosLeitor}</span>
            </button>
            {/* aria-live (e não role="status"): avisa a troca de tamanho sem ser um segundo "status" da página. */}
            <span className="adaptar-indicador" aria-live="polite">
              <span>{TEXTOS_ADAPTACAO.tamanho[atual]}</span>
              <span className="adaptar-passos" aria-hidden="true">
                {TAMANHOS.map((t, i) => (
                  <i key={t} data-cheio={i <= indice ? '' : undefined} />
                ))}
              </span>
            </span>
            <button
              type="button"
              className="botao botao-secundario botao-menor adaptar-passo"
              aria-disabled={indice === TAMANHOS.length - 1}
              onClick={() => passo(1)}
            >
              {TEXTOS_ADAPTACAO.mais}
              <span className="so-leitor">{TEXTOS_ADAPTACAO.maisLeitor}</span>
            </button>
          </div>

          <Liga
            texto={TEXTOS_ADAPTACAO.contraste}
            ligado={estado.contraste}
            aoAlternar={() => mudar({ ...estado, contraste: !estado.contraste })}
          />
          <Liga
            texto={TEXTOS_ADAPTACAO.dislexia}
            ligado={estado.dislexia}
            aoAlternar={() => mudar({ ...estado, dislexia: !estado.dislexia })}
          />
        </div>
      </div>
    </section>
  );
}
