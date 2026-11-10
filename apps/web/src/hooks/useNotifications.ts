// apps/web/src/hooks/useNotifications.ts
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';
import {
  DOT_ATENCAO_ANOS,
  DOT_VENCIDO_ANOS,
  SULCO_ATENCAO_MM,
  SULCO_CRITICO_MM,
} from '@force/shared';

/* ============================================================
   TIPOS
   ============================================================ */

export type TipoNotificacao = 'alerta' | 'aviso' | 'info' | 'sucesso';

export type Notificacao = {
  id: string;
  tipo: TipoNotificacao;
  titulo: string;
  descricao: string;
  tempo: string;
  lida: boolean;
  acao?: { label: string; href: string };
};

type EventoProximo = {
  id: number;
  codigo: string | null;
  tipo: string;
  descricao: string;
  prazo: string;
  diasRestantes: number;
};

type NotificacoesResponse = {
  eventos: {
    vencidos: number;
    vencendo7d: number;
    proximos: EventoProximo[];
  };
  pneus: {
    sulcoCritico: number;
    sulcoAtencao: number;
    dotVencido: number;
    dotAtencao: number;
  };
  lixeira: { antigos30d: number };
  ativos: {
    bloqueados: number;
    comPendencias: number;
    semChecklist: number;
  };
  subAtivos: { semClasse: number };
};

/* ============================================================
   HELPERS DE TEMPO
   ============================================================ */

function formatarTempo(dataISO: string): string {
  if (!dataISO) return 'agora';
  const d = new Date(dataISO);
  if (isNaN(d.getTime())) return 'agora';
  const diff = Date.now() - d.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min}min`;
  const h = Math.floor(diff / 3600000);
  if (h < 24) return `há ${h}h`;
  const dias = Math.floor(diff / 86400000);
  if (dias < 7) return `há ${dias}d`;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

/* ============================================================
   BACKUP — localStorage
   ============================================================ */

const CHAVE_BACKUP = 'force:ultimo-backup';

export function registrarBackup() {
  try {
    localStorage.setItem(CHAVE_BACKUP, new Date().toISOString());
  } catch {
    /* ignora */
  }
}

function lerUltimoBackup(): string | null {
  try {
    return localStorage.getItem(CHAVE_BACKUP);
  } catch {
    return null;
  }
}

/* ============================================================
   IMPORTAÇÕES — localStorage (últimas 5)
   ============================================================ */

const CHAVE_IMPORTACOES = 'force:importacoes-recentes';

export type ImportacaoRecente = {
  id: string;
  arquivo: string;
  quando: string;
  ativos: number;
  subAtivos: number;
  pneus: number;
  eventos: number;
  erros: number;
};

export function registrarImportacao(i: Omit<ImportacaoRecente, 'id' | 'quando'>) {
  try {
    const raw = localStorage.getItem(CHAVE_IMPORTACOES);
    const lista: ImportacaoRecente[] = raw ? JSON.parse(raw) : [];
    lista.unshift({
      ...i,
      id: `imp-${Date.now()}`,
      quando: new Date().toISOString(),
    });
    localStorage.setItem(
      CHAVE_IMPORTACOES,
      JSON.stringify(lista.slice(0, 5)),
    );
  } catch {
    /* ignora */
  }
}

function lerImportacoes(): ImportacaoRecente[] {
  try {
    const raw = localStorage.getItem(CHAVE_IMPORTACOES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/* ============================================================
   HOOK
   ============================================================ */

export function useNotifications() {
const q = useQuery({
  queryKey: ['notificacoes'],
  queryFn: () => apiFetch<NotificacoesResponse>('/dashboard/notificacoes'),
  staleTime: 30_000,
  refetchInterval: 60_000,
  refetchIntervalInBackground: true,  // ← ADICIONAR
  refetchOnWindowFocus: true,          // ← garantir
});

  const notificacoes = useMemo<Notificacao[]>(() => {
    const lista: Notificacao[] = [];
    const d = q.data;
    if (!d) return lista;

    /* ---------- 1) EVENTOS VENCIDOS ---------- */
    if (d.eventos.vencidos > 0) {
      lista.push({
        id: `eventos-vencidos:${d.eventos.vencidos}`,
        tipo: 'alerta',
        titulo: `${d.eventos.vencidos} evento${d.eventos.vencidos > 1 ? 's' : ''} com prazo vencido`,
        descricao:
          'Eventos com prazo expirado e ainda em aberto. Revise e atualize o status.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver eventos', href: '/eventos' },
      });
    }

    /* ---------- 2) EVENTOS VENCENDO EM 7 DIAS ---------- */
    if (d.eventos.vencendo7d > 0) {
      lista.push({
        id: `eventos-vencendo:${d.eventos.vencendo7d}`,
        tipo: 'aviso',
        titulo: `${d.eventos.vencendo7d} evento${d.eventos.vencendo7d > 1 ? 's' : ''} vence${d.eventos.vencendo7d > 1 ? 'm' : ''} em até 7 dias`,
        descricao:
          'Eventos com prazo próximo. Priorize a resolução para evitar atrasos.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver eventos', href: '/eventos' },
      });
    }

    /* ---------- 3) EVENTOS PRÓXIMOS (detalhe, só os 3 mais urgentes) ---------- */
    d.eventos.proximos.slice(0, 3).forEach((e) => {
      const prefixo = e.codigo ? `${e.codigo} — ` : '';
      lista.push({
        id: `evento-${e.id}-${e.prazo}`,
        tipo: e.diasRestantes <= 2 ? 'alerta' : 'aviso',
        titulo: `${prefixo}${e.tipo}`,
        descricao: `${e.descricao} · vence em ${e.diasRestantes}d`,
        tempo: formatarTempo(e.prazo),
        lida: false,
        acao: { label: 'Ver evento', href: '/eventos' },
      });
    });

    /* ---------- 4) PNEUS COM SULCO CRÍTICO ---------- */
    if (d.pneus.sulcoCritico > 0) {
      lista.push({
        id: `pneus-sulco-critico:${d.pneus.sulcoCritico}`,
        tipo: 'alerta',
        titulo: `${d.pneus.sulcoCritico} pneu${d.pneus.sulcoCritico > 1 ? 's' : ''} com sulco crítico (< ${SULCO_CRITICO_MM}mm)`,
        descricao:
          'Pneus abaixo do limite de segurança. Providencie substituição imediata.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver pneus', href: '/pneus' },
      });
    }

    /* ---------- 5) PNEUS COM SULCO EM ATENÇÃO ---------- */
    if (d.pneus.sulcoAtencao > 0) {
      lista.push({
        id: `pneus-sulco-atencao:${d.pneus.sulcoAtencao}`,
        tipo: 'aviso',
        titulo: `${d.pneus.sulcoAtencao} pneu${d.pneus.sulcoAtencao > 1 ? 's' : ''} com sulco entre ${SULCO_CRITICO_MM}–${SULCO_ATENCAO_MM}mm`,
        descricao:
          'Pneus próximos do limite. Planeje a substituição nas próximas revisões.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver pneus', href: '/pneus' },
      });
    }

    /* ---------- 6) PNEUS COM DOT VENCIDO ---------- */
    if (d.pneus.dotVencido > 0) {
      lista.push({
        id: `pneus-dot-vencido:${d.pneus.dotVencido}`,
        tipo: 'alerta',
        titulo: `${d.pneus.dotVencido} pneu${d.pneus.dotVencido > 1 ? 's' : ''} com DOT vencido (≥ ${DOT_VENCIDO_ANOS} anos)`,
        descricao:
          `Pneus com ${DOT_VENCIDO_ANOS} anos ou mais de fabricação. Risco de falha estrutural.`,
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver pneus', href: '/pneus' },
      });
    }

    /* ---------- 7) PNEUS COM DOT EM ATENÇÃO ---------- */
    if (d.pneus.dotAtencao > 0) {
      lista.push({
        id: `pneus-dot-atencao:${d.pneus.dotAtencao}`,
        tipo: 'aviso',
        titulo: `${d.pneus.dotAtencao} pneu${d.pneus.dotAtencao > 1 ? 's' : ''} com DOT entre ${DOT_ATENCAO_ANOS}–${DOT_VENCIDO_ANOS} anos`,
        descricao: 'Pneus se aproximando do limite de validade.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver pneus', href: '/pneus' },
      });
    }

    /* ---------- 8) ATIVOS BLOQUEADOS ---------- */
    if (d.ativos.bloqueados > 0) {
      lista.push({
        id: `ativos-bloqueados:${d.ativos.bloqueados}`,
        tipo: 'aviso',
        titulo: `${d.ativos.bloqueados} ativo${d.ativos.bloqueados > 1 ? 's' : ''} indisponível${d.ativos.bloqueados > 1 ? 'eis' : ''}`,
        descricao:
          'Ativos marcados como indisponíveis. Verifique os motivos do bloqueio.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver ativos', href: '/ativos' },
      });
    }

    /* ---------- 9) ATIVOS COM PENDÊNCIAS ---------- */
    if (d.ativos.comPendencias > 0) {
      lista.push({
        id: `ativos-pendencias:${d.ativos.comPendencias}`,
        tipo: 'aviso',
        titulo: `${d.ativos.comPendencias} ativo${d.ativos.comPendencias > 1 ? 's' : ''} com pendências abertas`,
        descricao: 'Checklists com pendências abertas precisam de atenção.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver ativos', href: '/ativos' },
      });
    }

    /* ---------- 10) ATIVOS SEM CHECKLIST ---------- */
    if (d.ativos.semChecklist > 0) {
      lista.push({
        id: `ativos-sem-checklist:${d.ativos.semChecklist}`,
        tipo: 'info',
        titulo: `${d.ativos.semChecklist} ativo${d.ativos.semChecklist > 1 ? 's' : ''} sem checklist`,
        descricao: 'Ativos sem link de checklist cadastrado.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver ativos', href: '/ativos' },
      });
    }

    /* ---------- 11) SUB-ATIVOS SEM CLASSE ---------- */
    if (d.subAtivos.semClasse > 0) {
      lista.push({
        id: `sub-sem-classe:${d.subAtivos.semClasse}`,
        tipo: 'info',
        titulo: `${d.subAtivos.semClasse} sub-ativo${d.subAtivos.semClasse > 1 ? 's' : ''} sem classe definida`,
        descricao: 'Sub-ativos ainda em ND. Classifique para melhorar os indicadores.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver sub-ativos', href: '/sub-ativos' },
      });
    }

    /* ---------- 12) LIXEIRA COM ITENS ANTIGOS ---------- */
    if (d.lixeira.antigos30d > 0) {
      lista.push({
        id: `lixeira-antiga:${d.lixeira.antigos30d}`,
        tipo: 'info',
        titulo: `${d.lixeira.antigos30d} item${d.lixeira.antigos30d > 1 ? 'ns' : ''} na lixeira há 30+ dias`,
        descricao:
          'Itens antigos na lixeira. Considere excluir permanentemente ou restaurar.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver lixeira', href: '/lixeira' },
      });
    }

    /* ---------- 13) BACKUP ANTIGO ---------- */
    const ultimoBackup = lerUltimoBackup();
    if (ultimoBackup) {
      const dias = Math.floor(
        (Date.now() - new Date(ultimoBackup).getTime()) / 86400000,
      );
      if (dias >= 30) {
        lista.push({
          id: `backup-antigo:${dias}`,
          tipo: 'aviso',
          titulo: `Último backup há ${dias} dias`,
          descricao: 'Recomendado fazer backup a cada 30 dias.',
          tempo: formatarTempo(ultimoBackup),
          lida: false,
          acao: { label: 'Fazer backup', href: '/configuracoes' },
        });
      }
    } else {
      lista.push({
        id: 'backup-nunca',
        tipo: 'info',
        titulo: 'Nenhum backup registrado',
        descricao: 'Recomendado exportar o banco periodicamente.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Fazer backup', href: '/configuracoes' },
      });
    }

    /* ---------- 14) IMPORTAÇÕES RECENTES ---------- */
    const importacoes = lerImportacoes();
    importacoes.slice(0, 2).forEach((imp) => {
      const total = imp.ativos + imp.subAtivos + imp.pneus + imp.eventos;
      lista.push({
        id: `importacao-${imp.id}`,
        tipo: imp.erros > 0 ? 'aviso' : 'sucesso',
        titulo: `Importação de ${imp.arquivo}`,
        descricao:
          imp.erros > 0
            ? `${total} registros importados · ${imp.erros} erro${imp.erros > 1 ? 's' : ''}`
            : `${total} registros importados com sucesso`,
        tempo: formatarTempo(imp.quando),
        lida: false,
        acao: { label: 'Ver importações', href: '/importar' },
      });
    });

    return lista;
  }, [q.data]);

  return {
    notificacoes,
    carregando: q.isLoading,
    refetch: q.refetch,
  };
}

/* ============================================================
   ESTADO DE "LIDAS" — localStorage
   ============================================================ */

const CHAVE_LIDAS = 'force:notif-lidas';

export function lerLidas(): Set<string> {
  try {
    const raw = localStorage.getItem(CHAVE_LIDAS);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

export function salvarLidas(ids: Set<string>) {
  try {
    localStorage.setItem(CHAVE_LIDAS, JSON.stringify(Array.from(ids)));
  } catch {
    /* ignora */
  }
}