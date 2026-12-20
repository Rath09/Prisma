// Confere, para TODAS as perguntas que aparecem para a pessoa (abertura, núcleo e módulos), quais
// opções têm figura. Uma opção "tem figura" quando tem `pictograma.busca_arasaac_pt` E o arquivo
// public/pictogramas/<nome>.png existe (mesma regra de `caminhoPictograma` em tela.ts).
//   node scripts/conferir-pictogramas.mjs
// Imprime um resumo e grava a lista do que ficou sem figura em docs/pictogramas-faltando.md.
//
// Perguntas do tipo `auto` não aparecem para a pessoa e ficam de fora. Opções com `showIf`
// próprio contam (podem aparecer). O texto "Não sei" / "Pular" não é opção do JSON.

import { readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const JSON_PERGUNTAS = join(RAIZ, 'src', 'data', 'questionario-perfil.json');
const PASTA = join(RAIZ, 'public', 'pictogramas');
const SAIDA = join(RAIZ, 'docs', 'pictogramas-faltando.md');
const CAMINHOS_CRITICOS = new Set(['abertura', 'nucleo']);

// Escolhas feitas à mão na S32 (termo antigo -> termo novo). Fica aqui para o relatório não se perder.
const NOTAS_APROXIMADAS = [
  'A09 "Tenho TDAH": "TDAH" não existe; usa "atenção" (pessoa ouvindo com atenção). Fraca: trocar por texto só se a equipe achar que confunde.',
  'A09 "Tenho deficiência visual": "deficiência visual" -> "cego".',
  'A09 "Tenho deficiência auditiva": "deficiência auditiva" -> "surdo".',
  'A09 "Tenho deficiência intelectual": "deficiência intelectual" -> "cérebro" (figura neutra).',
  'A06a "Com um gesto ou sinal" e N03 "Com gestos": "gesto" -> "língua gestual".',
  'N05 "Barulho": "barulho" -> "ruidoso".',
  'N06 e L02 "Um pouco difícil": "mais ou menos" -> "pouco". K03 "Às vezes": "mais ou menos" -> "às vezes".',
  'N07 "Sair do lugar": "ir embora" -> "sair".',
  'E01 "Na frente": "frente" -> "à frente" (dois círculos, o da frente em vermelho; abstrata).',
  'T03 e W01 (resumo): "resumo" -> "relatório". W01 e W03 (exemplo): "exemplo" -> "mostrar".',
  'L01 e C03 "junto": "juntos" -> "cooperar". C02 "texturas": "textura" -> "rugoso".',
];

const nomeDoArquivo = (busca) =>
  busca
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

async function existe(caminho) {
  try {
    return (await stat(caminho)).size > 0;
  } catch {
    return false;
  }
}

async function main() {
  const q = JSON.parse(await readFile(JSON_PERGUNTAS, 'utf8'));
  const manifesto = JSON.parse(await readFile(join(PASTA, 'manifesto.json'), 'utf8'));
  const semResultadoManifesto = new Set(manifesto.semResultado ?? []);

  const linhas = [];
  for (const p of q.perguntas) {
    if (p.tipo === 'auto') continue;
    for (const o of p.opcoes ?? []) {
      const busca = o.pictograma?.busca_arasaac_pt?.trim() ?? '';
      let estado;
      if (!busca) estado = 'sem_busca';
      else if (await existe(join(PASTA, `${nomeDoArquivo(busca)}.png`))) estado = 'com_figura';
      else estado = 'sem_resultado';
      linhas.push({
        secao: p.secao,
        pergunta: p.id,
        valor: o.valor,
        rotulo: o.rotulo,
        busca,
        estado,
        noManifesto: busca ? semResultadoManifesto.has(busca) : false,
      });
    }
  }

  const contar = (lista) => ({
    total: lista.length,
    com: lista.filter((l) => l.estado === 'com_figura').length,
    semBusca: lista.filter((l) => l.estado === 'sem_busca').length,
    semResultado: lista.filter((l) => l.estado === 'sem_resultado').length,
  });
  const pct = (r) => (r.total === 0 ? '100%' : `${((r.com / r.total) * 100).toFixed(1)}%`);

  const geral = contar(linhas);
  const secoes = [...new Set(linhas.map((l) => l.secao))];
  const porSecao = secoes.map((s) => [s, contar(linhas.filter((l) => l.secao === s))]);

  console.log(
    `Total de opções: ${geral.total} | com figura: ${geral.com} (${pct(geral)}) | sem busca: ${geral.semBusca} | busca sem resultado: ${geral.semResultado}`,
  );
  for (const [s, r] of porSecao) {
    console.log(
      `  ${s.padEnd(18)} ${String(r.com).padStart(3)}/${String(r.total).padEnd(3)} ${pct(r).padStart(6)}  sem busca ${r.semBusca}, sem resultado ${r.semResultado}`,
    );
  }
  const critico = linhas.filter((l) => CAMINHOS_CRITICOS.has(l.secao));
  const rc = contar(critico);
  console.log(`Abertura + núcleo: ${rc.com}/${rc.total} (${pct(rc)})`);

  const faltando = linhas.filter((l) => l.estado !== 'com_figura');
  const md = [
    '# Opções sem figura (pictogramas ARASAAC)',
    '',
    'Gerado por `node scripts/conferir-pictogramas.mjs`. Uma opção sem figura cai no formato de lista (só texto), que já funciona.',
    '',
    `Resumo: ${geral.com} de ${geral.total} opções com figura (${pct(geral)}). Sem busca: ${geral.semBusca}. Busca sem resultado: ${geral.semResultado}. Abertura + núcleo: ${rc.com}/${rc.total}.`,
    '',
    '| Seção | Com figura | Total | % |',
    '| --- | ---: | ---: | ---: |',
    ...porSecao.map(([s, r]) => `| ${s} | ${r.com} | ${r.total} | ${pct(r)} |`),
    '',
    '## O que ficou sem figura',
    '',
    faltando.length === 0
      ? 'Nada: todas as opções têm figura.'
      : '| Seção | Pergunta | Opção | Rótulo | Busca | Situação |\n| --- | --- | --- | --- | --- | --- |',
    ...faltando.map(
      (l) =>
        `| ${l.secao} | ${l.pergunta} | ${l.valor} | ${l.rotulo} | ${l.busca || '-'} | ${l.estado === 'sem_busca' ? 'sem busca' : 'busca sem resultado'} |`,
    ),
    '',
    '## Figuras escolhidas por aproximação (conferir com o Fundador)',
    '',
    'O ARASAAC não tem pictograma para estas ideias; a busca usa o termo mais próximo que existe (S32).',
    '',
    ...NOTAS_APROXIMADAS.map((n) => `- ${n}`),
    '',
  ].join('\n');
  await writeFile(SAIDA, md);
  console.log(`Lista gravada em ${SAIDA}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
