// Preparação dos testes de componente (ambiente jsdom): matchers de DOM e limpeza entre testes.
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';

// `findBy`/`waitFor` esperam até 1 s por padrão. Com a suíte inteira rodando em paralelo, um passo
// do wizard (ou o foco que vai ao título num efeito) às vezes passa disso sem haver defeito: dá
// folga ao que se espera, sem mudar o que cada teste confere.
configure({ asyncUtilTimeout: 4000 });

afterEach(() => {
  cleanup();
});
