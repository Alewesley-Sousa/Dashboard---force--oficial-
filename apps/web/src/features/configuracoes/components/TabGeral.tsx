import { useState } from 'react';
import {
  Bell,
  Keyboard,
  Zap,
  AlertTriangle,
  Check,
  RotateCcw,
  Trash2,
  Download,
  Upload,
  ExternalLink,
  BookOpen,
  Users,
  Lock,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfigCard } from './ConfigCard';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/utils';

/* ============================================================
   TOGGLES DE NOTIFICAÇÃO
   ============================================================ */

type PreferenciasNotif = {
  eventosAbertos: boolean;
  bloqueados: boolean;
  importacaoConcluida: boolean;
  errosSistema: boolean;
};

const NOTIF_PADRAO: PreferenciasNotif = {
  eventosAbertos: true,
  bloqueados: true,
  importacaoConcluida: true,
  errosSistema: false,
};

function lerNotifLocalStorage(): PreferenciasNotif {
  try {
    const salvo = localStorage.getItem('force:notif');
    if (salvo) return { ...NOTIF_PADRAO, ...JSON.parse(salvo) };
  } catch {
    // ignora
  }
  return NOTIF_PADRAO;
}

function useNotificacoes() {
  const [prefs, setPrefs] = useState<PreferenciasNotif>(() => lerNotifLocalStorage());

  function toggle(chave: keyof PreferenciasNotif) {
    const novo = { ...prefs, [chave]: !prefs[chave] };
    setPrefs(novo);
    localStorage.setItem('force:notif', JSON.stringify(novo));
  }

  return { prefs, toggle };
}

/* ============================================================
   TOGGLE VISUAL
   ============================================================ */

function ToggleLinha({
  titulo,
  descricao,
  ativo,
  onChange,
}: {
  titulo: string;
  descricao: string;
  ativo: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={cn(
        'flex items-start justify-between gap-3 rounded-lg border bg-card p-2.5 text-left transition-all',
        ativo
          ? 'border-accent/40 bg-accent/[0.03]'
          : 'border-border hover:border-accent/30',
      )}
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-[11.5px] font-semibold text-text">{titulo}</span>
        <span className="text-[9.5px] leading-snug text-text-ter">{descricao}</span>
      </div>
      <div
        className={cn(
          'relative h-5 w-9 shrink-0 rounded-full transition-colors',
          ativo ? 'bg-accent' : 'bg-border',
        )}
      >
        <div
          className={cn(
            'absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all',
            ativo ? 'left-[18px]' : 'left-0.5',
          )}
        >
          {ativo && <Check size={10} className="m-auto mt-0.5 text-accent" />}
        </div>
      </div>
    </button>
  );
}

/* ============================================================
   ATALHOS DE TECLADO
   ============================================================ */

const ATALHOS = [
  { teclas: ['/'], descricao: 'Focar na busca' },
  { teclas: ['ESC'], descricao: 'Fechar modal / sair do foco' },
  { teclas: ['Ctrl', 'K'], descricao: 'Command palette (planejado)' },
  { teclas: ['Ctrl', 'N'], descricao: 'Novo registro (contexto da página)' },
  { teclas: ['Ctrl', 'S'], descricao: 'Salvar formulário aberto' },
  { teclas: ['↑', '↓'], descricao: 'Navegar em listas' },
  { teclas: ['Enter'], descricao: 'Confirmar / abrir detalhes' },
  { teclas: ['?'], descricao: 'Mostrar esta ajuda' },
];

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex min-w-[20px] items-center justify-center rounded border border-border-sub bg-subcard px-1.5 py-0.5 font-mono text-[10px] font-bold text-text-sec shadow-sm">
      {children}
    </kbd>
  );
}

/* ============================================================
   AÇÕES RÁPIDAS
   ============================================================ */

function AcoesRapidas() {
  function acao(titulo: string, url?: string) {
    if (url) {
      window.location.href = url;
      return;
    }
    toast.info(`${titulo} — em breve`);
  }

  const acoes = [
    {
      icone: Download,
      titulo: 'Exportar dados',
      desc: 'Baixar planilha completa',
      url: '/configuracoes?aba=backup',
    },
    {
      icone: Upload,
      titulo: 'Importar dados',
      desc: 'Enviar planilha existente',
      url: '/importar',
    },
    {
      icone: Trash2,
      titulo: 'Ver lixeira',
      desc: 'Restaurar itens excluídos',
      url: '/lixeira',
    },
    {
      icone: BookOpen,
      titulo: 'Documentação',
      desc: 'Guia de uso do sistema',
      url: '/configuracoes?aba=sobre',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {acoes.map((a) => {
        const Icone = a.icone;
        return (
          <button
            key={a.titulo}
            type="button"
            onClick={() => acao(a.titulo, a.url)}
            className="group flex flex-col items-start gap-1.5 rounded-lg border border-border bg-card p-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-sm"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent/10 text-accent transition group-hover:bg-accent group-hover:text-white">
              <Icone size={13} />
            </div>
            <div>
              <span className="block text-[11px] font-bold text-text">
                {a.titulo}
              </span>
              <span className="block text-[9px] leading-tight text-text-ter">
                {a.desc}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================
   COMPONENTE PRINCIPAL
   ============================================================ */

export function TabGeral() {
  const { prefs, toggle } = useNotificacoes();
  const [confirmandoReset, setConfirmandoReset] = useState(false);
  const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);

  function resetarPreferencias() {
    Object.keys(prefs).forEach((k) => {
      const chave = k as keyof PreferenciasNotif;
      if (prefs[chave] !== NOTIF_PADRAO[chave]) toggle(chave);
    });
    setConfirmandoReset(false);
    toast.success('Preferências restauradas');
  }

  function limparCache() {
    localStorage.removeItem('force:notif');
    localStorage.removeItem('force:config');
    setConfirmandoLimpar(false);
    toast.success('Cache limpo. Recarregue a página.');
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* NOTIFICAÇÕES */}
        <ConfigCard
          icone={Bell}
          titulo="Notificações"
          descricao="Escolha quando quer ser avisado sobre mudanças no sistema"
          cor="accent"
        >
          <div className="flex flex-col gap-1.5">
            <ToggleLinha
              titulo="Eventos abertos"
              descricao="Quando um evento é aberto (avaria, vistoria, etc.)"
              ativo={prefs.eventosAbertos}
              onChange={() => toggle('eventosAbertos')}
            />
            <ToggleLinha
              titulo="Ativos bloqueados"
              descricao="Quando um ativo entra na classe D ou é marcado indisponível"
              ativo={prefs.bloqueados}
              onChange={() => toggle('bloqueados')}
            />
            <ToggleLinha
              titulo="Importação concluída"
              descricao="Quando uma planilha termina de ser processada"
              ativo={prefs.importacaoConcluida}
              onChange={() => toggle('importacaoConcluida')}
            />
            <ToggleLinha
              titulo="Erros do sistema"
              descricao="Falhas na API, timeout ou problemas técnicos"
              ativo={prefs.errosSistema}
              onChange={() => toggle('errosSistema')}
            />
          </div>
        </ConfigCard>

        {/* ATALHOS DE TECLADO */}
        <ConfigCard
          icone={Keyboard}
          titulo="Atalhos de teclado"
          descricao="Acelere o uso do sistema com combinações de tecla"
          cor="ciano"
        >
          <div className="flex flex-col divide-y divide-border-sub rounded-lg border border-border-sub">
            {ATALHOS.map((atalho, i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5"
              >
                <span className="text-[11px] text-text-sec">
                  {atalho.descricao}
                </span>
                <div className="flex items-center gap-1">
                  {atalho.teclas.map((t, j) => (
                    <span key={j} className="flex items-center gap-0.5">
                      <Kbd>{t}</Kbd>
                      {j < atalho.teclas.length - 1 && (
                        <span className="text-[9px] text-text-ter">+</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[9.5px] text-text-ter">
            Atalhos funcionam quando você não está digitando em um campo.
          </p>
        </ConfigCard>

        {/* AÇÕES RÁPIDAS */}
        <ConfigCard
          icone={Zap}
          titulo="Ações rápidas"
          descricao="Atalhos para as tarefas mais comuns"
          cor="verde"
        >
          <AcoesRapidas />
        </ConfigCard>

        {/* INFORMAÇÕES DO SISTEMA */}
        <ConfigCard
          icone={Users}
          titulo="Informações do sistema"
          descricao="Dados técnicos e visão geral"
          cor="amarelo"
        >
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[9px] uppercase tracking-wider text-text-ter">
                Ambiente
              </span>
              <span className="block font-semibold text-text">
                Desenvolvimento
              </span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[9px] uppercase tracking-wider text-text-ter">
                Usuário
              </span>
              <span className="block font-semibold text-text">Gestor</span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[9px] uppercase tracking-wider text-text-ter">
                Última sessão
              </span>
              <span className="block font-semibold text-text">
                {new Date().toLocaleDateString('pt-BR')}
              </span>
            </div>
            <div className="rounded border border-border-sub bg-subcard px-2 py-1.5">
              <span className="block text-[9px] uppercase tracking-wider text-text-ter">
                Local
              </span>
              <span className="block font-semibold text-text">
                localhost
              </span>
            </div>
          </div>
        </ConfigCard>

        {/* ZONA DE PERIGO */}
        <ConfigCard
          icone={AlertTriangle}
          titulo="Zona de perigo"
          descricao="Ações irreversíveis que afetam seu ambiente"
          cor="amarelo"
        >
          <div className="flex flex-col gap-2">
            <div className="flex items-start gap-2 rounded-lg border border-d/30 bg-d/[0.04] p-2.5">
              <Lock size={12} className="mt-0.5 shrink-0 text-d" />
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-d">
                  Ações protegidas
                </span>
                <span className="text-[9.5px] leading-snug text-text-sec">
                  Nenhuma dessas ações apaga dados do banco — só preferências locais
                  e cache do navegador.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmandoReset(true)}
              className="flex items-center justify-between gap-2 rounded-lg border border-c/30 bg-c/[0.04] px-2.5 py-2 text-left transition hover:border-[#8F6D2E] hover:bg-[#8F6D2E]/10"
            >
              <div className="flex items-center gap-2">
                <RotateCcw size={12} className="text-[#8F6D2E]" />
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-[#8F6D2E]">
                    Restaurar preferências
                  </span>
                  <span className="text-[9px] text-text-ter">
                    Volta notificações e atalhos ao padrão
                  </span>
                </div>
              </div>
              <ExternalLink size={10} className="text-text-ter" />
            </button>

            <button
              type="button"
              onClick={() => setConfirmandoLimpar(true)}
              className="flex items-center justify-between gap-2 rounded-lg border border-d/30 bg-d/[0.04] px-2.5 py-2 text-left transition hover:border-d hover:bg-d/10"
            >
              <div className="flex items-center gap-2">
                <Trash2 size={12} className="text-d" />
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-d">
                    Limpar cache local
                  </span>
                  <span className="text-[9px] text-text-ter">
                    Remove preferências salvas neste navegador
                  </span>
                </div>
              </div>
              <ExternalLink size={10} className="text-text-ter" />
            </button>
          </div>
        </ConfigCard>
      </div>

      <ConfirmDialog
        aberto={confirmandoReset}
        titulo="Restaurar preferências?"
        descricao="Suas escolhas de notificação e atalhos voltarão ao padrão de fábrica. Não afeta os dados do sistema."
        variante="default"
        textoConfirmar="Restaurar"
        onConfirmar={resetarPreferencias}
        onCancelar={() => setConfirmandoReset(false)}
      />

      <ConfirmDialog
        aberto={confirmandoLimpar}
        titulo="Limpar cache local?"
        descricao="Remove todas as preferências salvas neste navegador. Você vai precisar recarregar a página."
        variante="danger"
        textoConfirmar="Limpar cache"
        onConfirmar={limparCache}
        onCancelar={() => setConfirmandoLimpar(false)}
      />
    </>
  );
}