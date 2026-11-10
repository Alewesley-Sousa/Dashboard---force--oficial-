import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Entidade, Severidade } from '@force/shared';
import { apiFetch } from '@/lib/api/client';

export type EstadoItem = 'pendente' | 'adiado' | 'tratado';

export type ItemCentral = {
  item: string;
  rotulo: string;
  mensagem: string;
  estado: EstadoItem;
  ate: string | null;
};

export type AlertaCentral = {
  id: number;
  nome: string;
  severidade: Severidade;
  entidade: Entidade;
  href: string;
  plural: string;
  itens: ItemCentral[];
};

type RespostaCentral = { alertas: AlertaCentral[]; adiar_dias: number[] };

const CHAVE = ['alertas', 'central'] as const;

export function useCentralAlertas() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: () => apiFetch<RespostaCentral>('/alertas/central'),
    staleTime: 15_000,
  });
}

function useAposMudar() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: CHAVE });
    void qc.invalidateQueries({ queryKey: ['notificacoes'] });
  };
}

export function useDarBaixa() {
  const aposMudar = useAposMudar();
  return useMutation({
    mutationFn: (p: { alertaId: number; item: string; tipo: 'adiado' | 'tratado'; dias?: number }) =>
      apiFetch<void>(`/alertas/${p.alertaId}/baixas`, {
        method: 'POST',
        body: { item: p.item, tipo: p.tipo, dias: p.dias },
      }),
    onSuccess: aposMudar,
  });
}

export function useDesfazerBaixa() {
  const aposMudar = useAposMudar();
  return useMutation({
    mutationFn: (p: { alertaId: number; item: string }) =>
      apiFetch<void>(`/alertas/${p.alertaId}/baixas?item=${encodeURIComponent(p.item)}`, { method: 'DELETE' }),
    onSuccess: aposMudar,
  });
}

export type LinhaCentral = ItemCentral & { alerta: AlertaCentral };

/** Aplana os alertas em linhas, já ordenadas por severidade. */
export function linhasDe(alertas: AlertaCentral[]): LinhaCentral[] {
  const peso: Record<Severidade, number> = { critico: 0, atencao: 1, info: 2 };
  return alertas
    .flatMap((a) => a.itens.map((i) => ({ ...i, alerta: a })))
    .sort((x, y) => peso[x.alerta.severidade] - peso[y.alerta.severidade] || x.alerta.nome.localeCompare(y.alerta.nome));
}

function celula(v: string): string {
  return `"${v.replace(/"/g, '""')}"`;
}

/** CSV (com BOM, para abrir certo no Excel) das linhas visíveis. */
export function paraCsv(linhas: LinhaCentral[]): string {
  const cab = ['Alerta', 'Severidade', 'Item', 'Mensagem', 'Estado', 'Adiado até'];
  const corpo = linhas.map((l) =>
    [l.alerta.nome, l.alerta.severidade, l.item, l.mensagem, l.estado, l.ate ?? ''].map(celula).join(';'),
  );
  return '﻿' + [cab.map(celula).join(';'), ...corpo].join('\r\n');
}
