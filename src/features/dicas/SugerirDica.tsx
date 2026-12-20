import { useEffect, useId, useRef, useState } from 'react';
import { ErroSugerirDica, type CodigoErroDica } from '../convidado/dados';
import { LIMITE_DICA, TEXTOS_DICAS, nomeSugerir, textoContador } from './textos-dicas';
import './dicas.css';

export interface SugerirDicaProps {
  /** Título da seção, para o nome acessível do botão (há um botão por seção). */
  tituloDaSecao: string;
  /** Envia a dica. Rejeita com `ErroSugerirDica` quando o banco recusa. */
  enviar: (texto: string) => Promise<unknown>;
}

const MENSAGEM_DO_ERRO: Record<CodigoErroDica, string> = {
  DC001: TEXTOS_DICAS.erroLinkInativo,
  DC002: TEXTOS_DICAS.erroSecao,
  DC003: TEXTOS_DICAS.erroTextoInvalido,
  DC004: TEXTOS_DICAS.erroLimite,
};

/**
 * "Sugerir uma dica que funcionou" (regra 10) para o convidado: um botão discreto que abre um campo
 * curto (até 140 letras), sem conta e sem ver nada além do que o link já mostra. O foco vai ao campo
 * ao abrir e volta ao botão ao fechar. O contador fica em `aria-describedby`: não é anunciado a
 * cada letra, só avisa quando chega ao limite.
 */
export function SugerirDica({ tituloDaSecao, enviar }: SugerirDicaProps) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviada, setEnviada] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  // O foco só volta ao botão depois de o formulário ter fechado de verdade (não na primeira renderização).
  const voltarFoco = useRef(false);
  const id = useId();
  const campoId = `${id}-campo`;
  const apoioId = `${id}-apoio`;
  const contadorId = `${id}-contador`;
  const erroId = `${id}-erro`;

  useEffect(() => {
    if (aberto) campo.current?.focus();
    else if (voltarFoco.current) {
      voltarFoco.current = false;
      botao.current?.focus();
    }
  }, [aberto]);

  function abrir() {
    setEnviada(false);
    setErro(null);
    setAberto(true);
  }

  function fechar() {
    voltarFoco.current = true;
    setAberto(false);
    setTexto('');
    setErro(null);
  }

  async function aoEnviar() {
    if (enviando) return;
    if (texto.trim() === '') {
      setErro(TEXTOS_DICAS.erroVazio);
      campo.current?.focus();
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await enviar(texto.trim());
      setEnviada(true);
      fechar();
    } catch (e) {
      setErro(e instanceof ErroSugerirDica ? MENSAGEM_DO_ERRO[e.codigo] : TEXTOS_DICAS.erroGeral);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="sugerir-dica">
      {/* A região fica sempre na página: o aviso de "enviada" é lido quando o texto entra nela. */}
      <p className="sugerir-dica-enviada" role="status">
        {enviada && TEXTOS_DICAS.enviada}
      </p>

      {aberto ? (
        <form
          className="sugerir-dica-form"
          onSubmit={(e) => {
            e.preventDefault();
            void aoEnviar();
          }}
        >
          <label htmlFor={campoId} className="sugerir-dica-rotulo">
            {TEXTOS_DICAS.campoRotulo}
          </label>
          <p id={apoioId} className="sugerir-dica-apoio">
            {TEXTOS_DICAS.campoApoio} {TEXTOS_DICAS.campoExemplo}
          </p>
          <textarea
            id={campoId}
            ref={campo}
            className="sugerir-dica-campo"
            rows={3}
            maxLength={LIMITE_DICA}
            value={texto}
            // Uma frase só: quebra de linha vira espaço.
            onChange={(e) => setTexto(e.target.value.replace(/\s*\n\s*/g, ' '))}
            aria-describedby={`${apoioId} ${contadorId}${erro ? ` ${erroId}` : ''}`}
            aria-invalid={erro ? true : undefined}
          />
          <p id={contadorId} className="sugerir-dica-contador">
            {textoContador(texto.length)}
          </p>
          <p className="so-leitor" role="status">
            {texto.length >= LIMITE_DICA && TEXTOS_DICAS.limiteAtingido}
          </p>
          {erro && (
            <p id={erroId} className="sugerir-dica-erro" role="alert">
              {erro}
            </p>
          )}
          <div className="sugerir-dica-acoes">
            <button type="submit" className="botao botao-principal" aria-disabled={enviando}>
              {enviando ? TEXTOS_DICAS.enviando : TEXTOS_DICAS.enviar}
            </button>
            <button type="button" className="botao botao-secundario" onClick={fechar}>
              {TEXTOS_DICAS.cancelar}
            </button>
          </div>
        </form>
      ) : (
        <button
          ref={botao}
          type="button"
          className="sugerir-dica-botao"
          aria-label={nomeSugerir(tituloDaSecao)}
          onClick={abrir}
        >
          {TEXTOS_DICAS.sugerir}
        </button>
      )}
    </div>
  );
}
