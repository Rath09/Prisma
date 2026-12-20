import { caminhoPictograma } from '../questionario/tela';
import { BUSCA_ARASAAC_FRASES, type IdFrasePronta } from './textos-comunicar';

// Pictograma ARASAAC de cada frase pronta, no modo figuras. O termo de busca vem da tabela de
// textos (S54a); o caminho segue a mesma convenção do questionário. Todos já estão em
// public/pictogramas/ (manifesto.json e tela /creditos). Cartão criado pela pessoa não tem figura.
export function pictogramaDaFrase(id: IdFrasePronta): string {
  return caminhoPictograma(BUSCA_ARASAAC_FRASES[id]);
}
