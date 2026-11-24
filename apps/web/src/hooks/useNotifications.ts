// apps/web/src/hooks/useNotifications.ts
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client';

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

type AlertaPersonalizado = {
  id: number;
  nome: string;
  severidade: 'info' | 'atencao' | 'critico';
  entidade: string;
  href: string;
  plural: string;
  total: number;
  amostra: string[];
  mensagens: string[];
};

type NotificacoesResponse = {
  /** Regras em vigor (Configurações → Regras), usadas nos textos. */
  config: {
    sulco_critico_mm: number;
    sulco_atencao_mm: number;
    dot_atencao_anos: number;
    dot_vencido_anos: number;
    evento_vencendo_dias: number;
    lixeira_antiga_dias: number;
  };
  eventos: {
    vencidos: number;
    vencendo: number;
    proximos: EventoProximo[];
  };
  pneus: {
    sulcoCritico: number;
    sulcoAtencao: number;
    dotVencido: number;
    dotAtencao: number;
  };
  lixeira: { antigos: number };
  sincronizacao?: { ausentes: number; mudancas: number };
  ativos: {
    bloqueados: number;
    comPendencias: number;
    semChecklist: number;
  };
  subAtivos: { semClasse: number };
  personalizados: AlertaPersonalizado[];
  backup: { ultimoEm: string | null; intervaloHoras: number };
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
    const cfg = d.config;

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

    /* ---------- 2) EVENTOS VENCENDO ---------- */
    if (d.eventos.vencendo > 0) {
      lista.push({
        id: `eventos-vencendo:${d.eventos.vencendo}`,
        tipo: 'aviso',
        titulo: `${d.eventos.vencendo} evento${d.eventos.vencendo > 1 ? 's' : ''} vence${d.eventos.vencendo > 1 ? 'm' : ''} em até ${cfg.evento_vencendo_dias} dias`,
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
        titulo: `${d.pneus.sulcoCritico} pneu${d.pneus.sulcoCritico > 1 ? 's' : ''} com sulco crítico (< ${cfg.sulco_critico_mm}mm)`,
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
        titulo: `${d.pneus.sulcoAtencao} pneu${d.pneus.sulcoAtencao > 1 ? 's' : ''} com sulco entre ${cfg.sulco_critico_mm}–${cfg.sulco_atencao_mm}mm`,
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
        titulo: `${d.pneus.dotVencido} pneu${d.pneus.dotVencido > 1 ? 's' : ''} com DOT vencido (≥ ${cfg.dot_vencido_anos} anos)`,
        descricao:
          `Pneus com ${cfg.dot_vencido_anos} anos ou mais de fabricação. Risco de falha estrutural.`,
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
        titulo: `${d.pneus.dotAtencao} pneu${d.pneus.dotAtencao > 1 ? 's' : ''} com DOT entre ${cfg.dot_atencao_anos}–${cfg.dot_vencido_anos} anos`,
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
    if (d.lixeira.antigos > 0) {
      lista.push({
        id: `lixeira-antiga:${d.lixeira.antigos}`,
        tipo: 'info',
        titulo: `${d.lixeira.antigos} item${d.lixeira.antigos > 1 ? 'ns' : ''} na lixeira há mais de ${cfg.lixeira_antiga_dias} dias`,
        descricao:
          'Itens antigos na lixeira. Considere excluir permanentemente ou restaurar.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Ver lixeira', href: '/lixeira' },
      });
    }

    /* ---------- 12b) SINCRONIZAÇÃO COM A PLANILHA ---------- */
    const sync = d.sincronizacao;
    if (sync && sync.mudancas > 0) {
      lista.push({
        id: `sync-mudancas:${sync.mudancas}`,
        tipo: 'aviso',
        titulo: `${sync.mudancas} mudança${sync.mudancas > 1 ? 's' : ''} da planilha aguardando decisão`,
        descricao: 'Campos rígidos vieram diferentes. Aceite ou rejeite cada mudança.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Revisar', href: '/sincronizacao' },
      });
    }
    if (sync && sync.ausentes > 0) {
      lista.push({
        id: `sync-ausentes:${sync.ausentes}`,
        tipo: 'aviso',
        titulo: `${sync.ausentes} item${sync.ausentes > 1 ? 'ns' : ''} sumiu${sync.ausentes > 1 ? 'ram' : ''} da planilha`,
        descricao: 'Estão no sistema, mas não aparecem mais na planilha. Decida manter ou enviar para a Lixeira.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Revisar', href: '/sincronizacao' },
      });
    }

    /* ---------- 13) ALERTAS PERSONALIZADOS ---------- */
    d.personalizados.forEach((a) => {
      const tipo: TipoNotificacao =
        a.severidade === 'critico' ? 'alerta' : a.severidade === 'atencao' ? 'aviso' : 'info';
      const mostradas = a.mensagens.slice(0, 3);
      lista.push({
        id: `alerta-${a.id}:${a.total}`,
        tipo,
        titulo: `${a.total} ${a.plural} — ${a.nome}`,
        descricao: `${mostradas.join(' · ')}${a.total > mostradas.length ? ' …' : ''}`,
        tempo: 'agora',
        lida: false,
        acao: { label: 'Abrir central de alertas', href: '/alertas' },
      });
    });

    /* ---------- 14) BACKUP (feito pelo servidor) ---------- */
    if (d.backup.intervaloHoras > 0) {
      const ultimo = d.backup.ultimoEm;
      const horas = ultimo ? (Date.now() - new Date(ultimo).getTime()) / 3600000 : Infinity;
      if (horas > d.backup.intervaloHoras * 2 + 1) {
        lista.push({
          id: ultimo ? `backup-atrasado:${Math.floor(horas / 24)}` : 'backup-nunca',
          tipo: 'aviso',
          titulo: ultimo
            ? `Último backup há ${Math.floor(horas / 24)} dia(s)`
            : 'Nenhum backup do banco ainda',
          descricao: 'O backup automático deveria ter rodado. Verifique se a API está ligada e a pasta de backups.',
          tempo: ultimo ? formatarTempo(ultimo) : 'agora',
          lida: false,
          acao: { label: 'Ver backups', href: '/configuracoes?aba=backup' },
        });
      }
    } else {
      lista.push({
        id: 'backup-desligado',
        tipo: 'info',
        titulo: 'Backup automático desligado',
        descricao: 'Ligue em Configurações → Regras para não depender de lembrar de exportar.',
        tempo: 'agora',
        lida: false,
        acao: { label: 'Abrir regras', href: '/configuracoes?aba=regras' },
      });
    }

    /* ---------- 15) IMPORTAÇÕES RECENTES ---------- */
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