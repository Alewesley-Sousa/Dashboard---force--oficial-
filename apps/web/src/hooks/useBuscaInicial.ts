import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Estado da busca de uma lista, já preenchido com `?busca=` da URL (atalhos vindos de outras telas). */
export function useBuscaInicial() {
  const [params] = useSearchParams();
  return useState(() => params.get('busca') ?? '');
}
