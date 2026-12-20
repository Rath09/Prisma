// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { listarRascunhosLocais } from './repositorio';

const P = 'sou-assim:perfil:rascunho-';

function guardar(id: string, atualizadoEm: string, respostas: Record<string, unknown>) {
  window.localStorage.setItem(
    `${P}${id}`,
    JSON.stringify({ id: `rascunho-${id}`, respostas, perguntaAtual: null, atualizadoEm }),
  );
}

describe('listarRascunhosLocais', () => {
  beforeEach(() => window.localStorage.clear());

  it('ignora a chave :perfil-criado (valor é um UUID puro) e ainda lista os rascunhos', () => {
    guardar('a', '2026-11-30T10:00:00.000Z', { A01: { valores: ['eu'] } });
    window.localStorage.setItem(`${P}a:perfil-criado`, '3f2b8c1e-7d5a-4c1b-9e0f-1a2b3c4d5e6f');
    expect(listarRascunhosLocais()).toEqual([
      { id: 'rascunho-a', atualizadoEm: '2026-11-30T10:00:00.000Z' },
    ]);
  });

  it('um item ilegível deixa só ele de fora', () => {
    guardar('a', '2026-11-30T10:00:00.000Z', { A01: { valores: ['eu'] } });
    window.localStorage.setItem(`${P}quebrado`, '{nao-e-json');
    expect(listarRascunhosLocais().map((r) => r.id)).toEqual(['rascunho-a']);
  });

  it('lista o rascunho sem respostas (parou na primeira pergunta)', () => {
    guardar('vazio', '2026-11-30T10:00:00.000Z', {});
    expect(listarRascunhosLocais().map((r) => r.id)).toEqual(['rascunho-vazio']);
  });

  it('dos vazios entra só o mais recente; os com resposta entram todos, do mais recente ao mais antigo', () => {
    guardar('vazio-velho', '2026-11-30T08:00:00.000Z', {});
    guardar('vazio-novo', '2026-11-30T12:00:00.000Z', {});
    guardar('cheio-velho', '2026-11-30T09:00:00.000Z', { A01: { valores: ['eu'] } });
    guardar('cheio-novo', '2026-11-30T11:00:00.000Z', { A01: { valores: ['eu'] } });
    expect(listarRascunhosLocais().map((r) => r.id)).toEqual([
      'rascunho-vazio-novo',
      'rascunho-cheio-novo',
      'rascunho-cheio-velho',
    ]);
  });
});
