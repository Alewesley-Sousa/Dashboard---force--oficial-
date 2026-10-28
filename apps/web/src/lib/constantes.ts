import opcoes from '@/config/opcoes.json';

/* ---------- Listas padrão (vindas do JSON) ---------- */
export const CONTRATOS: string[] = opcoes.contratos;
export const TIPOS_ATIVO: string[] = opcoes.tiposAtivo;
export const STATUS_ATIVO: string[] = opcoes.statusAtivo;
export const TIPOS_EVENTO: string[] = opcoes.tiposEvento;
export const STATUS_SUB_ATIVO: string[] = opcoes.statusSubAtivo;
export const POSICOES_PNEU: string[] = opcoes.posicoesPneu;
export const TIPOS_SUB_ATIVO: string[] = opcoes.tiposSubAtivo;
export const MARCAS_SUB_ATIVO: string[] = opcoes.marcasSubAtivo;
export const MODELOS_SUB_ATIVO: string[] = opcoes.modelosSubAtivo;
export const MARCAS_PNEU: string[] = opcoes.marcasPneu;
export const MEDIDAS_PNEU: string[] = opcoes.medidasPneu;
export const EIXOS_PNEU: string[] = opcoes.eixosPneu;
export const LADOS_PNEU: string[] = opcoes.ladosPneu;
/* ---------- Helpers de conversão para { valor, label } ---------- */
const toOpcoes = (arr: string[]) => arr.map((v) => ({ valor: v, label: v }));

export const CONTRATOS_OPCOES = toOpcoes(CONTRATOS);
export const TIPOS_ATIVO_OPCOES = toOpcoes(TIPOS_ATIVO);
export const STATUS_ATIVO_OPCOES = toOpcoes(STATUS_ATIVO);
export const TIPOS_EVENTO_OPCOES = toOpcoes(TIPOS_EVENTO);
export const STATUS_SUB_ATIVO_OPCOES = toOpcoes(STATUS_SUB_ATIVO);
export const POSICOES_PNEU_OPCOES = toOpcoes(POSICOES_PNEU);
export const TIPOS_SUB_ATIVO_OPCOES = toOpcoes(TIPOS_SUB_ATIVO);
export const MARCAS_SUB_ATIVO_OPCOES = toOpcoes(MARCAS_SUB_ATIVO);
export const MODELOS_SUB_ATIVO_OPCOES = toOpcoes(MODELOS_SUB_ATIVO);
export const MARCAS_PNEU_OPCOES = toOpcoes(MARCAS_PNEU);
export const MEDIDAS_PNEU_OPCOES = toOpcoes(MEDIDAS_PNEU);
export const EIXOS_PNEU_OPCOES = toOpcoes(EIXOS_PNEU);
export const LADOS_PNEU_OPCOES = toOpcoes(LADOS_PNEU);

/* ---------- Classes (domínio fixo) ---------- */
export const CLASSES_OPCOES = [
  { valor: 'A', label: 'A — Apto' },
  { valor: 'B', label: 'B — Apto c/ pendências' },
  { valor: 'C', label: 'C — Crítico' },
  { valor: 'D', label: 'D — Inapto' },
  { valor: 'ND', label: 'N/D — Não definido' },
];

/* ---------- Util ---------- */
export function uniq(arr: string[]): string[] {
  const vistos = new Set<string>();
  const out: string[] = [];
  for (const v of arr) {
    const k = v.trim();
    if (!k || vistos.has(k)) continue;
    vistos.add(k);
    out.push(k);
  }
  return out;
}