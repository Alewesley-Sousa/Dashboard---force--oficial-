export type Sugestao = {
  texto: string;
  /** Rótulo do campo de onde veio (ex.: "Placa"). */
  categoria: string;
  /** Quantas vezes o valor aparece nos dados (desempata o ranking). */
  frequencia: number;
};

export type CampoSugestao<T> = {
  categoria: string;
  valor: (item: T) => string | number | null | undefined;
};

/** Normaliza para comparação: minúsculas, sem acento, sem espaços nas pontas. */
export function normalizar(t: string): string {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Valores distintos (e quantas vezes aparecem) dos campos escolhidos. Placeholders "-" são ignorados. */
export function montarSugestoes<T>(itens: T[], campos: CampoSugestao<T>[]): Sugestao[] {
  const mapa = new Map<string, Sugestao>();
  for (const item of itens) {
    for (const c of campos) {
      const bruto = c.valor(item);
      const texto = bruto === null || bruto === undefined ? '' : String(bruto).trim();
      if (!texto || texto === '-') continue;
      const chave = `${c.categoria}\u0000${texto}`;
      const atual = mapa.get(chave);
      if (atual) atual.frequencia += 1;
      else mapa.set(chave, { texto, categoria: c.categoria, frequencia: 1 });
    }
  }
  return [...mapa.values()];
}

/**
 * Sugestões para o que foi digitado. Ordem: começa com o termo > começa uma palavra >
 * contém; depois a mais frequente; depois alfabética. Não repete o texto já digitado.
 */
export function filtrarSugestoes(todas: Sugestao[], termo: string, limite = 6): Sugestao[] {
  const t = normalizar(termo);
  if (!t) return [];
  const vistos = new Set<string>();
  const pontuadas: Array<{ s: Sugestao; peso: number; norm: string }> = [];
  for (const s of todas) {
    const n = normalizar(s.texto);
    if (n === t || vistos.has(n)) continue;
    const pos = n.indexOf(t);
    if (pos === -1) continue;
    vistos.add(n);
    const peso = pos === 0 ? 0 : /[\s\-/(]/.test(n[pos - 1] ?? '') ? 1 : 2;
    pontuadas.push({ s, peso, norm: n });
  }
  pontuadas.sort(
    (a, b) => a.peso - b.peso || b.s.frequencia - a.s.frequencia || a.norm.localeCompare(b.norm),
  );
  return pontuadas.slice(0, limite).map((p) => p.s);
}

/** Divide o texto em [antes, trecho que casa, depois] para destacar o que foi digitado. */
export function partirDestaque(texto: string, termo: string): [string, string, string] {
  const t = normalizar(termo);
  if (!t) return [texto, '', ''];
  // normalizar pode mudar o tamanho (acentos decompostos): mapeia posição por caractere
  let norm = '';
  const mapa: number[] = [];
  [...texto].forEach((ch, i) => {
    const n = normalizar(ch);
    for (let k = 0; k < n.length; k++) mapa.push(i);
    norm += n;
  });
  const pos = norm.indexOf(t);
  if (pos === -1) return [texto, '', ''];
  const chars = [...texto];
  const ini = mapa[pos]!;
  const fim = mapa[pos + t.length - 1]! + 1;
  return [chars.slice(0, ini).join(''), chars.slice(ini, fim).join(''), chars.slice(fim).join('')];
}
