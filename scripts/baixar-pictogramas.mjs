// Baixa os pictogramas ARASAAC que as opções do questionário pedem (campo `busca_arasaac_pt`)
// e grava em public/pictogramas/, com um manifesto.json. Rode uma vez e versione as imagens:
//   node scripts/baixar-pictogramas.mjs
//
// - O nome do arquivo segue a convenção de src/features/questionario/tela.ts (`caminhoPictograma`):
//   a busca sem acento, em minúsculas, com hífen no lugar de espaço e símbolos → <nome>.png
// - Já baixado = não baixa de novo (pode rodar de novo sem medo).
// - Escolha do resultado: ignora pictograma marcado como violência ou sexo e só aceita o que tem a
//   palavra buscada inteira como palavra-chave (o primeiro da lista que servir).
// - Busca sem resultado entra em `semResultado` no manifesto (a opção fica só com texto).
// - Percorre o JSON inteiro (abertura, núcleo e todos os módulos: escola, trabalho, lazer, saúde,
//   terapia, casa, crise...), não só uma seção. Para ver o que ainda falta por opção:
//   node scripts/conferir-pictogramas.mjs (grava docs/pictogramas-faltando.md).
// - Se uma busca não tem palavra-chave exata no ARASAAC (português de Portugal), troque o termo no
//   JSON por um que exista (teste em https://api.arasaac.org/v1/pictograms/pt/search/<termo>).
//
// Licença das imagens: CC BY-NC-SA 4.0. Autor: Sergio Palao. Origem: ARASAAC (https://arasaac.org),
// do Governo de Aragão. O texto de créditos fica na rota /creditos.

import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const JSON_PERGUNTAS = join(RAIZ, 'src', 'data', 'questionario-perfil.json');
const PASTA = join(RAIZ, 'public', 'pictogramas');
const API = 'https://api.arasaac.org/v1/pictograms/pt/search/';
const IMAGEM = (id) => `https://static.arasaac.org/pictograms/${id}/${id}_300.png`;
const PAUSA_MS = 200;

const semAcento = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Mesma regra de `caminhoPictograma` em tela.ts. */
const nomeDoArquivo = (busca) =>
  semAcento(busca)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// O ARASAAC usa português de Portugal. Para estas buscas, o termo do JSON não existe como
// palavra-chave; tentamos o termo ao lado (conferido à mão na API). O arquivo continua com o
// nome da busca original, que é o que o app pede.
// "barulho" saiu do JSON de propósito: "fazer barulho" devolvia alguém lavando louça (id 38945);
// a opção "Barulho" usa a busca "ruidoso".
const ALTERNATIVAS = {
  animais: 'animal',
  camiseta: 't-shirt',
  celular: 'telemóvel',
  'fone de ouvido': 'auscultadores',
  ideia: 'ter uma ideia',
  longo: 'comprido',
  mensagem: 'mensagem escrita',
  segredo: 'guardar um segredo',
  trem: 'comboio',
  videogame: 'videojogo',
};

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function coletarBuscas(no, saida) {
  if (Array.isArray(no)) {
    no.forEach((n) => coletarBuscas(n, saida));
  } else if (no && typeof no === 'object') {
    if (typeof no.busca_arasaac_pt === 'string' && no.busca_arasaac_pt.trim() !== '') {
      saida.add(no.busca_arasaac_pt.trim());
    }
    Object.values(no).forEach((v) => coletarBuscas(v, saida));
  }
}

function escolher(resultados, busca) {
  const ok = resultados.filter((r) => !r.violence && !r.sex);
  if (ok.length === 0) return null;
  const alvo = semAcento(busca);
  const palavras = (r) => (r.keywords ?? []).map((k) => semAcento(k.keyword ?? ''));
  // A busca do ARASAAC é aproximada: "mais ou menos" devolve relógios e "deficiência visual" devolve
  // um quadro. Por isso só vale resultado cuja palavra-chave é a busca inteira...
  const exato = ok.find((r) => palavras(r).includes(alvo));
  if (exato) return { ...exato, aproximado: false };
  // ...ou, em busca de uma palavra só, uma palavra-chave da mesma raiz (animais ~ animal).
  if (/\s/.test(alvo) || alvo.length < 4) return null;
  const raiz = ok.find((r) =>
    palavras(r).some(
      (p) => p.length >= 4 && !/\s/.test(p) && (p.startsWith(alvo) || alvo.startsWith(p)),
    ),
  );
  return raiz ? { ...raiz, aproximado: true } : null;
}

async function buscar(busca) {
  const resp = await fetch(API + encodeURIComponent(busca));
  if (resp.status === 404) return [];
  if (!resp.ok) throw new Error(`busca "${busca}": HTTP ${resp.status}`);
  const dados = await resp.json();
  return Array.isArray(dados) ? dados : [];
}

async function existe(caminho) {
  try {
    return (await stat(caminho)).size > 0;
  } catch {
    return false;
  }
}

async function main() {
  // Com argumentos (node scripts/baixar-pictogramas.mjs trem), baixa só essas buscas (que não
  // estão no JSON do questionário, como as figuras de avatar) e junta ao manifesto que já existe.
  const avulsas = process.argv.slice(2);
  const buscas = new Set();
  if (avulsas.length > 0) avulsas.forEach((b) => buscas.add(b));
  else coletarBuscas(JSON.parse(await readFile(JSON_PERGUNTAS, 'utf8')), buscas);
  const lista = [...buscas].sort((a, b) => a.localeCompare(b, 'pt'));
  console.log(`${lista.length} buscas distintas`);

  await mkdir(PASTA, { recursive: true });
  const pictogramas = [];
  const semResultado = [];
  const porArquivo = new Map();

  for (const busca of lista) {
    const arquivo = `${nomeDoArquivo(busca)}.png`;
    if (porArquivo.has(arquivo)) {
      console.log(`  ! "${busca}" cai no mesmo arquivo de "${porArquivo.get(arquivo)}"`);
    }
    porArquivo.set(arquivo, busca);
    const destino = join(PASTA, arquivo);
    try {
      let escolhido = escolher(await buscar(busca), busca);
      await dormir(PAUSA_MS);
      if (!escolhido && ALTERNATIVAS[busca]) {
        escolhido = escolher(await buscar(ALTERNATIVAS[busca]), ALTERNATIVAS[busca]);
        if (escolhido) escolhido.aproximado = true;
        await dormir(PAUSA_MS);
      }
      if (!escolhido) {
        semResultado.push(busca);
        console.log(`  - sem resultado: ${busca}`);
        continue;
      }
      if (!(await existe(destino))) {
        const img = await fetch(IMAGEM(escolhido._id));
        if (!img.ok) throw new Error(`imagem ${escolhido._id}: HTTP ${img.status}`);
        await writeFile(destino, Buffer.from(await img.arrayBuffer()));
        await dormir(PAUSA_MS);
      }
      pictogramas.push({ busca, arquivo, id: escolhido._id });
      const palavra = (escolhido.keywords ?? [])[0]?.keyword ?? '';
      console.log(
        `  ${escolhido.aproximado ? '~' : '+'} ${busca} -> ${arquivo} (id ${escolhido._id}${escolhido.aproximado ? `, aproximado: "${palavra}"` : ''})`,
      );
    } catch (erro) {
      semResultado.push(busca);
      console.log(`  ! erro em "${busca}": ${erro.message}`);
    }
  }

  let todos = pictogramas;
  let faltam = semResultado;
  if (avulsas.length > 0) {
    const atual = JSON.parse(await readFile(join(PASTA, 'manifesto.json'), 'utf8'));
    const novos = new Set(pictogramas.map((p) => p.busca));
    todos = [...atual.pictogramas.filter((p) => !novos.has(p.busca)), ...pictogramas].sort((a, b) =>
      a.busca.localeCompare(b.busca, 'pt'),
    );
    faltam = [...new Set([...atual.semResultado, ...semResultado])].filter((b) => !novos.has(b));
  }
  const manifesto = {
    fonte: 'ARASAAC (https://arasaac.org), Governo de Aragão',
    autor: 'Sergio Palao',
    licenca: 'CC BY-NC-SA 4.0',
    pictogramas: todos,
    semResultado: faltam,
  };
  await writeFile(join(PASTA, 'manifesto.json'), JSON.stringify(manifesto, null, 2) + '\n');
  console.log(
    `\nBaixados/conferidos: ${pictogramas.length}. Sem resultado: ${semResultado.length}.`,
  );
  if (semResultado.length > 0) console.log(`Sem resultado: ${semResultado.join(', ')}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
