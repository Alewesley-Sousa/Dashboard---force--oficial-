import { useEffect, useRef } from 'react';

/**
 * Copia o texto de cada <th> para o atributo `data-rotulo` das células da mesma
 * coluna. O CSS `.tabela-cartoes` usa isso para mostrar a tabela como lista de
 * cartões em telas pequenas (cada valor aparece com o nome da coluna).
 */
export function useRotulosTabela() {
  const ref = useRef<HTMLTableElement>(null);

  useEffect(() => {
    const tabela = ref.current;
    if (!tabela) return;
    const rotulos = Array.from(tabela.querySelectorAll('thead th')).map((th) => {
      const t = th.textContent?.trim() ?? '';
      return t.toLowerCase() === 'ações' ? '' : t;
    });
    tabela.querySelectorAll('tbody tr').forEach((tr) => {
      Array.from(tr.children).forEach((td, i) => {
        if (td instanceof HTMLElement && td.dataset.rotulo !== (rotulos[i] ?? '')) {
          td.dataset.rotulo = rotulos[i] ?? '';
        }
      });
    });
  });

  return ref;
}
