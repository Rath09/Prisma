// S56: liga os modos na raiz e, com ?pagina=, mede a página real num quadro de 390 px.
const q = new URLSearchParams(location.search);

const aplicar = (raiz) => {
  if (q.get('contraste')) raiz.setAttribute('data-contraste', q.get('contraste'));
  if (q.get('tamanho')) raiz.setAttribute('data-tamanho', q.get('tamanho'));
  if (q.get('dislexia')) raiz.setAttribute('data-dislexia', q.get('dislexia'));
  if (q.get('zoom')) raiz.style.fontSize = q.get('zoom') + '%';
};

// O que passa da largura (rolagem horizontal) e o que fica cortado (overflow escondido).
const medir = (doc) => {
  const vw = doc.documentElement.clientWidth;
  const nome = (e) =>
    e.tagName.toLowerCase() +
    (typeof e.className === 'string' && e.className.trim()
      ? '.' + e.className.trim().split(/\s+/).join('.')
      : '');
  const achados = [];
  for (const e of doc.querySelectorAll('body *')) {
    const r = e.getBoundingClientRect();
    if (r.width === 0 || e.closest('.so-leitor')) continue;
    const cs = getComputedStyle(e);
    const txt = (e.textContent || '').trim().slice(0, 40);
    if (r.right > vw + 0.5) achados.push(['passa', nome(e), Math.round(r.right), txt]);
    const esconde = [cs.overflowX, cs.overflow].some((v) => v === 'hidden' || v === 'clip');
    if ((esconde || cs.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 1)
      achados.push(['corta', nome(e), e.scrollWidth, e.clientWidth, txt]);
  }
  // ?cadeia=seletor: larguras do elemento e dos pais, para achar quem empurra.
  const cadeia = [];
  let p = q.get('cadeia') && doc.querySelector(q.get('cadeia'));
  while (p && p !== doc.body) {
    const r = p.getBoundingClientRect();
    const cs = getComputedStyle(p);
    cadeia.push([
      nome(p),
      Math.round(r.left),
      Math.round(r.width),
      cs.display,
      cs.gridTemplateColumns,
    ]);
    p = p.parentElement;
  }
  return { vw, sw: doc.documentElement.scrollWidth, achados, cadeia };
};

aplicar(document.documentElement);

const pagina = q.get('pagina');
if (pagina) {
  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('bancada');
    b.innerHTML = '';
    b.style.padding = '0';
    const f = document.createElement('iframe');
    f.title = 'Página medida';
    f.style.height = (q.get('altura') || 3000) + 'px';
    // ?largura=195 imita o zoom de página de 200% num celular de 390 px.
    if (q.get('largura')) f.style.width = q.get('largura') + 'px';
    f.src = pagina;
    f.addEventListener('load', () => {
      // Espera a página sair do "Carregando..." (até 6 s), liga os modos e mede.
      let tentativas = 0;
      const esperar = () => {
        const doc = f.contentDocument;
        if (doc.querySelector('.carregando-texto') && tentativas++ < 20) {
          setTimeout(esperar, 300);
          return;
        }
        aplicar(doc.documentElement);
        setTimeout(() => {
          const pre = document.createElement('pre');
          pre.id = 'resultado';
          pre.textContent = JSON.stringify(medir(doc));
          document.body.replaceChildren(b, pre);
        }, 800);
      };
      setTimeout(esperar, 300);
    });
    b.appendChild(f);
  });
}
