import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmarSaida } from './ConfirmarSaida';

describe('ConfirmarSaida (teste sem conta)', () => {
  function montar() {
    const aoSair = vi.fn();
    const aoContinuar = vi.fn();
    render(<ConfirmarSaida aoSair={aoSair} aoContinuar={aoContinuar} />);
    return { aoSair, aoContinuar };
  }

  it('é um diálogo com título e explicação, e o foco começa em "Continuar aqui"', () => {
    montar();
    const dialogo = screen.getByRole('alertdialog', { name: 'Sair apaga este teste. Sair mesmo?' });
    expect(dialogo).toHaveAccessibleDescription(/o perfil e as respostas deste teste somem/);
    expect(screen.getByRole('button', { name: 'Continuar aqui' })).toHaveFocus();
  });

  it('"Sair" confirma e "Continuar aqui" desiste', async () => {
    const u = userEvent.setup();
    const { aoSair, aoContinuar } = montar();
    await u.click(screen.getByRole('button', { name: 'Continuar aqui' }));
    expect(aoContinuar).toHaveBeenCalledTimes(1);
    expect(aoSair).not.toHaveBeenCalled();
    await u.click(screen.getByRole('button', { name: 'Sair' }));
    expect(aoSair).toHaveBeenCalledTimes(1);
  });

  it('Esc desiste; o Tab fica preso nos dois botões', async () => {
    const u = userEvent.setup();
    const { aoContinuar } = montar();
    await u.tab();
    expect(screen.getByRole('button', { name: 'Sair' })).toHaveFocus();
    await u.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Continuar aqui' })).toHaveFocus();
    await u.tab();
    expect(screen.getByRole('button', { name: 'Sair' })).toHaveFocus();
    await u.keyboard('{Escape}');
    expect(aoContinuar).toHaveBeenCalledTimes(1);
  });
});
