// Página de EXEMPLO dos componentes de src/ui (só para conferir o visual e o teclado).
// Não faz parte do produto: textos aqui são de demonstração, não de pergunta do questionário.
// Modos pela URL: ?fonte=grande&figuras=todas|algumas|nenhuma&leitura=ler|ouvir|figuras
import { useEffect, useState } from 'react';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import {
  BotaoOuvir,
  BotoesNavegacao,
  Escala3,
  GrupoOpcoes,
  Progresso,
  type OpcaoUi,
} from '../../ui';

/** Carinha simples (SVG em data URI) no lugar de um pictograma ARASAAC. */
function carinha(boca: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<circle cx="32" cy="32" r="28" fill="#f7e3c8" stroke="#161618" stroke-width="4"/>` +
    `<circle cx="23" cy="26" r="3.5" fill="#161618"/><circle cx="41" cy="26" r="3.5" fill="#161618"/>` +
    `<path d="${boca}" fill="none" stroke="#161618" stroke-width="4" stroke-linecap="round"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const OPCOES_UNICA: OpcaoUi[] = [
  { valor: 'bem', rotulo: 'Fico bem', pictograma: carinha('M22 42 Q32 50 42 42') },
  { valor: 'pouco', rotulo: 'Incomoda um pouco', pictograma: carinha('M22 44 L42 44') },
  { valor: 'muito', rotulo: 'Incomoda muito', pictograma: carinha('M22 46 Q32 38 42 46') },
  // Imagem que não existe: a figura some e o cartão continua inteiro.
  { valor: 'depende', rotulo: 'Depende do lugar', pictograma: '/pictogramas/nao-existe.png' },
];

const OPCOES_MULTIPLA: OpcaoUi[] = [
  { valor: 'ler', rotulo: 'Ler com calma' },
  { valor: 'ouvir', rotulo: 'Ouvir a leitura', pictograma: carinha('M22 42 Q32 50 42 42') },
  { valor: 'figuras', rotulo: 'Ver figuras' },
  { valor: 'nenhuma', rotulo: 'Prefiro não dizer', exclusiva: true },
];

const OPCOES_ESCALA: OpcaoUi[] = [
  { valor: 'pouco', rotulo: 'Pouco', pictograma: carinha('M22 42 Q32 50 42 42') },
  { valor: 'medio', rotulo: 'Médio', pictograma: carinha('M22 44 L42 44') },
  { valor: 'muito', rotulo: 'Muito', pictograma: carinha('M22 46 Q32 38 42 46') },
];

/** Liga os modos de apresentação na raiz a partir da URL (o app de verdade faz isso pelas Prefs). */
function useModosDaUrl() {
  useEffect(() => {
    const raiz = document.documentElement;
    const params = new URLSearchParams(window.location.search);
    const mapa = { fonte: 'data-fonte', figuras: 'data-figuras', leitura: 'data-leitura' } as const;
    const ligados: string[] = [];
    for (const [param, atributo] of Object.entries(mapa)) {
      const valor = params.get(param);
      if (valor) {
        raiz.setAttribute(atributo, valor);
        ligados.push(atributo);
      }
    }
    return () => ligados.forEach((a) => raiz.removeAttribute(a));
  }, []);
}

export function ExemploComponentes() {
  useModosDaUrl();
  const [unica, setUnica] = useState<string[]>([]);
  const [multipla, setMultipla] = useState<string[]>(['ler']);
  const [escala, setEscala] = useState<string | null>(null);
  const [aviso, setAviso] = useState(false);
  const [ultimaAcao, setUltimaAcao] = useState('nenhuma ainda');

  return (
    <div className="pergunta">
      <Progresso posicao={3} total={12} />
      <h1 className="pergunta-titulo" tabIndex={-1}>
        Como você se sente com barulho alto?
      </h1>
      <p className="pergunta-apoio" id="apoio-exemplo">
        Página de exemplo dos componentes. Escolha uma opção.
      </p>
      <BotaoOuvir texto="Como você se sente com barulho alto?" />

      {aviso && (
        <div className="pergunta-aviso" role="alert">
          <span className="pergunta-aviso-icone" aria-hidden="true">
            !
          </span>
          <span>{TEXTOS_INTERFACE.semResposta}</span>
        </div>
      )}

      <GrupoOpcoes
        tipo="unica"
        legenda="Como você se sente com barulho alto?"
        opcoes={OPCOES_UNICA}
        valores={unica}
        aoMudar={(v) => {
          setUnica(v);
          setAviso(false);
        }}
        descritoPor="apoio-exemplo"
      />

      <h2>Múltipla, com opção exclusiva</h2>
      <GrupoOpcoes
        tipo="multipla"
        legenda="Como você prefere receber as perguntas?"
        opcoes={OPCOES_MULTIPLA}
        valores={multipla}
        aoMudar={setMultipla}
      />

      <h2>Escala de três pontos</h2>
      <Escala3
        legenda="O quanto o barulho atrapalha?"
        opcoes={OPCOES_ESCALA}
        valor={escala}
        aoMudar={setEscala}
      />

      <h2>Progresso sem número</h2>
      <Progresso posicao={null} total={12} textoSemNumero="Mais 1 pergunta sobre isso" />

      <p className="pergunta-salvo" role="status">
        {TEXTOS_INTERFACE.salvoSozinho} Última ação: {ultimaAcao}.
      </p>

      <BotoesNavegacao
        podeVoltar
        podeNaoSei
        podePular
        aoVoltar={() => setUltimaAcao('Voltar')}
        aoNaoSei={() => setUltimaAcao('Não sei')}
        aoPular={() => setUltimaAcao('Pular')}
        aoContinuar={() => setUltimaAcao('Continuar')}
        continuarSemResposta={unica.length === 0}
        aoContinuarSemResposta={() => setAviso(true)}
      />
    </div>
  );
}
