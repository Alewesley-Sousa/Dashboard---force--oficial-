/**
 * "Hoje" no fuso da operação (o servidor costuma rodar em UTC; a operação é
 * no Brasil). O fuso vem das configurações e pode mudar a qualquer momento,
 * por isso o relógio é criado por requisição.
 */
export type Relogio = {
  hojeISO: () => string;
  daquiXDiasISO: (dias: number) => string;
  /** Dias inteiros entre duas datas YYYY-MM-DD (sem influência de fuso/hora). */
  diasEntre: (deISO: string, ateISO: string) => number;
  anoAtual: () => number;
};

export function criarRelogio(fuso: string): Relogio {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const dataISO = (d: Date) => fmt.format(d);
  const ms = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
  return {
    hojeISO: () => dataISO(new Date()),
    daquiXDiasISO: (dias) => dataISO(new Date(Date.now() + dias * 86_400_000)),
    diasEntre: (de, ate) => Math.round((ms(ate) - ms(de)) / 86_400_000),
    anoAtual: () => Number(dataISO(new Date()).slice(0, 4)),
  };
}

/** Aceita `YYYY-MM-DD…` ou `DD/MM/YYYY`; devolve `YYYY-MM-DD` ou `null`. */
export function paraISO(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const v = valor.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(v);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return null;
}
