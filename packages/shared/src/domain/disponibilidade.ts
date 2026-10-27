export type ContagemClasses = {
  A: number; B: number; C: number; D: number; ND: number;
};

export type Disponibilidade = {
  disponivel: number;
  indisponivel: number;
  nd: number;
  total: number;       // A + B + C + D (ND fora)
  percentual: number;  // 0–100 arredondado
  semIndisponiveis: boolean;
};

export function calcularDisponibilidade(c: ContagemClasses): Disponibilidade {
  const total = c.A + c.B + c.C + c.D;
  const disponivel = c.A + c.B + c.C;
  const indisponivel = c.D;
  const percentual = total ? Math.round((disponivel / total) * 100) : 0;
  return {
    disponivel,
    indisponivel,
    nd: c.ND,
    total,
    percentual,
    semIndisponiveis: indisponivel === 0,
  };
}