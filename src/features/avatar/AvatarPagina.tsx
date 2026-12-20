import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { TEXTOS_INTERFACE } from '../../app/textos-interface';
import { tituloDaPagina, useTituloDaPagina } from '../../app/useTituloDaPagina';
import {
  CORDOES_AVATAR,
  CORES_AVATAR,
  FIGURAS_AVATAR,
  comCordao,
  sugerirCordao,
  type AvatarPerfil,
  type CordaoAvatar,
  type CorAvatar,
  type FiguraAvatar,
} from '../../lib/avatar';
import { Avatar, Carregando, Mascote, useCarregando } from '../../ui';
import { SemPermissaoAvatar, type DadosAvatar, type FonteAvatar } from './dados';
import { fonteAvatar } from './fonte';
import { LegendaCordao } from './LegendaCordao';
import { NOME_DA_COR, NOME_DA_FIGURA, TEXTOS_AVATAR } from './textos-avatar';
import {
  NOME_DO_CORDAO,
  SIGNIFICADO_DO_CORDAO,
  TEXTOS_CORDAO,
  textoDaSugestao,
} from './textos-cordao';
import './avatar.css';

type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'erro' }
  | { tipo: 'nao-encontrado' }
  | { tipo: 'pronto'; dados: DadosAvatar };

type Forma = 'iniciais' | FiguraAvatar;

export interface AvatarPaginaProps {
  /** De onde vêm os dados. Padrão: a fonte do app; os testes passam a deles. */
  fonte?: FonteAvatar;
}

/** /perfil/:id/avatar — escolher entre iniciais ou uma figura, e uma cor, com prévia ao vivo. */
export function AvatarPagina({ fonte = fonteAvatar }: AvatarPaginaProps) {
  const { id = '' } = useParams();
  // key: trocar de perfil recomeça do "carregando".
  return <CarregarAvatar key={id} id={id} fonte={fonte} />;
}

function CarregarAvatar({ id, fonte }: { id: string; fonte: FonteAvatar }) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);
  const mostrarCarregando = useCarregando(estado.tipo === 'carregando');
  useTituloDaPagina(tituloDaPagina(TEXTOS_AVATAR.titulo));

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
      <div className="avatar-pagina">
        <div className="mascote-linha">
          <Mascote pose="pensativo" tamanho={96} />
          <div>
            <h1>{TEXTOS_INTERFACE.perfilNaoEncontrado}</h1>
            <p>{TEXTOS_INTERFACE.perfilNaoEncontradoApoio}</p>
          </div>
        </div>
        <Link className="botao botao-principal" to="/perfil/novo">
          {TEXTOS_INTERFACE.comecarNovo}
        </Link>
      </div>
    );
  }
  if (estado.tipo === 'erro') {
    return (
      <div className="avatar-pagina">
        <div className="mascote-linha">
          <Mascote pose="pensativo" tamanho={96} />
          <div>
            <h1>{TEXTOS_AVATAR.erroTitulo}</h1>
            <p role="alert">{TEXTOS_AVATAR.erroTexto}</p>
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
          {TEXTOS_AVATAR.tentarDeNovo}
        </button>
      </div>
    );
  }
  return <EscolherAvatar id={id} dados={estado.dados} fonte={fonte} />;
}

function EscolherAvatar({
  id,
  dados,
  fonte,
}: {
  id: string;
  dados: DadosAvatar;
  fonte: FonteAvatar;
}) {
  const navegar = useNavigate();
  const [forma, setForma] = useState<Forma>(
    dados.avatar.tipo === 'figura' ? dados.avatar.figura : 'iniciais',
  );
  const [cor, setCor] = useState<CorAvatar>(dados.avatar.cor);
  // D35: padrão "sem cordão"; a sugestão pela A09 só marca a opção com um selo, nunca escolhe.
  const [cordao, setCordao] = useState<CordaoAvatar | null>(dados.avatar.cordao ?? null);
  const sugerido = sugerirCordao(dados.condicoes);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<'nenhum' | 'geral' | 'permissao'>('nenhum');

  const base: AvatarPerfil =
    forma === 'iniciais' ? { tipo: 'iniciais', cor } : { tipo: 'figura', figura: forma, cor };
  const escolhido = comCordao(base, cordao);

  async function salvar() {
    if (salvando) return;
    setSalvando(true);
    setErro('nenhum');
    try {
      await fonte.salvar(id, escolhido);
      void navegar(`/perfil/${id}`);
    } catch (e) {
      setErro(e instanceof SemPermissaoAvatar ? 'permissao' : 'geral');
      setSalvando(false);
    }
  }

  return (
    <div className="avatar-pagina">
      <section className="cartao avatar-cartao" aria-labelledby="avatar-titulo">
        <h1 id="avatar-titulo">{TEXTOS_AVATAR.titulo}</h1>
        <p className="avatar-apoio">{TEXTOS_AVATAR.apoio}</p>

        <div className="avatar-previa" role="group" aria-label={TEXTOS_AVATAR.previa}>
          <Avatar avatar={escolhido} nome={dados.nome} tamanho={120} />
          {cordao && <LegendaCordao cordao={cordao} />}
        </div>

        <fieldset className="avatar-grupo">
          <legend>{TEXTOS_AVATAR.grupoFormato}</legend>
          <div className="avatar-opcoes">
            <Escolha
              grupo="avatar-forma"
              valor="iniciais"
              nome={TEXTOS_AVATAR.iniciais}
              marcado={forma === 'iniciais'}
              aoMarcar={() => setForma('iniciais')}
            >
              <Avatar
                avatar={{ tipo: 'iniciais', cor }}
                nome={dados.nome}
                tamanho={56}
                decorativo
              />
            </Escolha>
            {FIGURAS_AVATAR.map((figura) => (
              <Escolha
                key={figura}
                grupo="avatar-forma"
                valor={figura}
                nome={NOME_DA_FIGURA[figura]}
                marcado={forma === figura}
                aoMarcar={() => setForma(figura)}
              >
                <Avatar avatar={{ tipo: 'figura', figura, cor }} tamanho={56} decorativo />
              </Escolha>
            ))}
          </div>
        </fieldset>

        <fieldset className="avatar-grupo">
          <legend>{TEXTOS_AVATAR.grupoCor}</legend>
          <div className="avatar-opcoes">
            {CORES_AVATAR.map((c) => (
              <Escolha
                key={c}
                grupo="avatar-cor"
                valor={c}
                nome={NOME_DA_COR[c]}
                marcado={cor === c}
                aoMarcar={() => setCor(c)}
              >
                <Avatar
                  avatar={{ tipo: 'iniciais', cor: c }}
                  nome={dados.nome}
                  tamanho={56}
                  decorativo
                />
              </Escolha>
            ))}
          </div>
        </fieldset>

        <fieldset className="avatar-grupo" aria-describedby="cordao-apoio cordao-aviso">
          <legend>{TEXTOS_CORDAO.grupo}</legend>
          <p id="cordao-apoio" className="avatar-apoio">
            {TEXTOS_CORDAO.apoio}
          </p>
          <p id="cordao-aviso" className="cordao-aviso">
            {TEXTOS_CORDAO.aviso}
          </p>
          {sugerido && <p className="cordao-sugestao">{textoDaSugestao(sugerido)}</p>}
          <div className="avatar-opcoes">
            <Escolha
              grupo="avatar-cordao"
              valor="nenhum"
              nome={TEXTOS_CORDAO.semCordao}
              marcado={cordao === null}
              aoMarcar={() => setCordao(null)}
            >
              <Avatar avatar={base} nome={dados.nome} tamanho={56} decorativo />
            </Escolha>
            {CORDOES_AVATAR.map((c) => (
              <Escolha
                key={c}
                grupo="avatar-cordao"
                valor={c}
                nome={NOME_DO_CORDAO[c]}
                detalhe={SIGNIFICADO_DO_CORDAO[c]}
                selo={c === sugerido ? TEXTOS_CORDAO.sugerido : undefined}
                marcado={cordao === c}
                aoMarcar={() => setCordao(c)}
              >
                <Avatar avatar={comCordao(base, c)} nome={dados.nome} tamanho={56} decorativo />
              </Escolha>
            ))}
          </div>
        </fieldset>

        {erro !== 'nenhum' && (
          <p className="avatar-erro" role="alert">
            {erro === 'permissao' ? TEXTOS_AVATAR.erroSemPermissao : TEXTOS_AVATAR.erroSalvar}
          </p>
        )}

        <div className="avatar-acoes">
          <button
            type="button"
            className="botao botao-principal"
            // aria-disabled (e não disabled): o botão mantém o foco enquanto salva
            aria-disabled={salvando}
            onClick={() => void salvar()}
          >
            {salvando
              ? TEXTOS_AVATAR.salvando
              : erro === 'geral'
                ? TEXTOS_AVATAR.tentarDeNovo
                : TEXTOS_AVATAR.salvar}
          </button>
          <Link className="botao botao-secundario" to={`/perfil/${id}`}>
            {TEXTOS_AVATAR.voltar}
          </Link>
        </div>
      </section>
    </div>
  );
}

interface EscolhaProps {
  grupo: string;
  valor: string;
  nome: string;
  /** Segunda linha, menor (o que o cordão sinaliza). O leitor de tela ouve "nome: detalhe". */
  detalhe?: string;
  /** Selo da opção sugerida ("Sugerido"). */
  selo?: string;
  marcado: boolean;
  aoMarcar: () => void;
  children: ReactNode;
}

/**
 * Uma opção de um grupo de rádio. O <input> é o controle de verdade (teclado, setas e leitor de tela
 * vêm do navegador) e cobre o cartão inteiro; o nome escrito é o rótulo, então a cor nunca é a única pista.
 */
function Escolha({ grupo, valor, nome, detalhe, selo, marcado, aoMarcar, children }: EscolhaProps) {
  // Com detalhe ou selo, o nome falado é montado aqui ("Cordão azul: autismo. Sugerido"): a pontuação
  // entre as linhas visuais não depende de como cada leitor de tela junta os pedaços do rótulo.
  const falado =
    detalhe || selo
      ? [nome + (detalhe ? `: ${detalhe}` : ''), selo].filter(Boolean).join('. ')
      : undefined;
  return (
    <label className="avatar-opcao">
      <input
        type="radio"
        name={grupo}
        value={valor}
        checked={marcado}
        onChange={aoMarcar}
        aria-label={falado}
      />
      <span className="avatar-opcao-visual">{children}</span>
      <span className="avatar-opcao-nome">
        {nome}
        {detalhe && <span className="avatar-opcao-detalhe">{detalhe}</span>}
      </span>
      {selo && <span className="avatar-opcao-selo">{selo}</span>}
    </label>
  );
}
