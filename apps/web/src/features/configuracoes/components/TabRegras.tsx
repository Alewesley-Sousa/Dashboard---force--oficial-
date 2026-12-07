import { useEffect, useMemo, useState } from 'react';
import { Bell, Clock, CircleDot, HardDrive, RotateCcw, Save, ScrollText, ShieldCheck, Trash2, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import {
  CHAVES_COM_CONFIRMACAO,
  validarConfig,
  type ChaveConfig,
  type ConfigRegras,
} from '@force/shared';
import { ApiError } from '@/lib/api/client';
import { cn } from '@/lib/utils';
import { ConfigCard } from './ConfigCard';
import { ConfirmacaoFrase } from './ConfirmacaoFrase';
import {
  useConfiguracoes,
  useRestaurarPadroes,
  useSalvarConfiguracoes,
} from '../hooks/useConfiguracoes';

/* ============================================================
   DEFINIÇÃO DOS CAMPOS
   ============================================================ */

type CampoNumerico = {
  chave: Exclude<ChaveConfig, 'fuso_horario'>;
  label: string;
  unidade: string;
  passo: number;
  ajuda: string;
};

type Grupo = {
  titulo: string;
  descricao: string;
  icone: LucideIcon;
  cor: 'accent' | 'ciano' | 'amarelo' | 'verde';
  campos: CampoNumerico[];
};

const GRUPOS: Grupo[] = [
  {
    titulo: 'Pneus',
    descricao: 'Quando um pneu passa a exigir atenção ou troca',
    icone: CircleDot,
    cor: 'ciano',
    campos: [
      { chave: 'sulco_critico_mm', label: 'Sulco crítico', unidade: 'mm', passo: 0.5, ajuda: 'Abaixo disto o pneu é crítico: trocar já.' },
      { chave: 'sulco_atencao_mm', label: 'Sulco em atenção', unidade: 'mm', passo: 0.5, ajuda: 'Abaixo disto (e acima do crítico) pede atenção.' },
      { chave: 'dot_atencao_anos', label: 'DOT em atenção', unidade: 'anos', passo: 0.5, ajuda: 'Idade do pneu em que o DOT entra em atenção.' },
      { chave: 'dot_vencido_anos', label: 'DOT vencido', unidade: 'anos', passo: 0.5, ajuda: 'Idade do pneu em que o DOT é considerado vencido.' },
    ],
  },
  {
    titulo: 'Prazos de eventos',
    descricao: 'Antecedência dos avisos',
    icone: Bell,
    cor: 'amarelo',
    campos: [
      { chave: 'evento_vencendo_dias', label: 'Avisar prazo com antecedência de', unidade: 'dias', passo: 1, ajuda: 'Eventos em aberto com prazo dentro deste período aparecem como "vencendo".' },
    ],
  },
  {
    titulo: 'Lixeira',
    descricao: 'O que é considerado um item antigo',
    icone: Trash2,
    cor: 'amarelo',
    campos: [
      { chave: 'lixeira_antiga_dias', label: 'Item antigo após', unidade: 'dias', passo: 1, ajuda: 'Muda destaques da Lixeira e os alertas. Pede confirmação ao salvar.' },
    ],
  },
  {
    titulo: 'Backup automático',
    descricao: 'Cópias do banco feitas pelo servidor',
    icone: HardDrive,
    cor: 'verde',
    campos: [
      { chave: 'backup_intervalo_horas', label: 'Fazer backup a cada', unidade: 'horas', passo: 1, ajuda: '0 desliga o backup automático.' },
      { chave: 'backup_manter', label: 'Manter os últimos', unidade: 'backups', passo: 1, ajuda: 'Os automáticos mais antigos são apagados. Os manuais nunca.' },
    ],
  },
  {
    titulo: 'Acesso e senhas',
    descricao: 'Regras de login para todos os usuários',
    icone: ShieldCheck,
    cor: 'verde',
    campos: [
      { chave: 'senha_tamanho_minimo', label: 'Tamanho mínimo da senha', unidade: 'caracteres', passo: 1, ajuda: 'Vale para novas senhas. Mais longo é mais seguro; 15 ou mais é o recomendado quando a senha é o único fator.' },
      { chave: 'sessao_inativa_minutos', label: 'Sair após ficar parado por', unidade: 'minutos', passo: 5, ajuda: '0 desliga. Quem fica sem usar o sistema por esse tempo precisa entrar de novo.' },
      { chave: 'senha_provisoria_horas', label: 'Senha provisória vale por', unidade: 'horas', passo: 1, ajuda: 'Passado esse prazo, o administrador precisa gerar outra.' },
    ],
  },
  {
    titulo: 'Auditoria',
    descricao: 'Por quanto tempo guardar quem fez o quê',
    icone: ScrollText,
    cor: 'verde',
    campos: [
      { chave: 'auditoria_retencao_dias', label: 'Guardar registros por', unidade: 'dias', passo: 1, ajuda: '0 = nunca apagar. Os mais antigos são removidos automaticamente (a limpeza também fica registrada). Para investigações, 365 dias ou mais é o usual; exporte em CSV antes de reduzir.' },
    ],
  },
];

const FUSOS = [
  'America/Sao_Paulo',
  'America/Manaus',
  'America/Belem',
  'America/Fortaleza',
  'America/Recife',
  'America/Bahia',
  'America/Cuiaba',
  'America/Porto_Velho',
  'America/Rio_Branco',
  'America/Noronha',
  'UTC',
];

const NOME_DA_CHAVE: Record<ChaveConfig, string> = {
  sulco_critico_mm: 'Sulco crítico',
  sulco_atencao_mm: 'Sulco em atenção',
  dot_atencao_anos: 'DOT em atenção',
  dot_vencido_anos: 'DOT vencido',
  evento_vencendo_dias: 'Antecedência do prazo de eventos',
  lixeira_antiga_dias: 'Dias para item antigo na Lixeira',
  fuso_horario: 'Fuso horário',
  backup_intervalo_horas: 'Intervalo do backup',
  backup_manter: 'Backups mantidos',
  auditoria_retencao_dias: 'Retenção da auditoria',
  senha_tamanho_minimo: 'Tamanho mínimo da senha',
  sessao_inativa_minutos: 'Limite de inatividade',
  senha_provisoria_horas: 'Validade da senha provisória',
};

type Rascunho = Record<ChaveConfig, string>;

function paraRascunho(c: ConfigRegras): Rascunho {
  return Object.fromEntries(Object.entries(c).map(([k, v]) => [k, String(v)])) as Rascunho;
}

function lerNumero(texto: string): number {
  const t = texto.trim().replace(',', '.');
  return t === '' ? NaN : Number(t);
}

function converter(r: Rascunho): Record<ChaveConfig, unknown> {
  const saida: Record<string, unknown> = {};
  for (const k of Object.keys(r) as ChaveConfig[]) {
    saida[k] = k === 'fuso_horario' ? r[k] : lerNumero(r[k]);
  }
  return saida as Record<ChaveConfig, unknown>;
}

/* ============================================================
   COMPONENTE
   ============================================================ */

export function TabRegras() {
  const { config, padroes, isLoading, isError } = useConfiguracoes();
  const salvar = useSalvarConfiguracoes();
  const restaurar = useRestaurarPadroes();

  const [rascunho, setRascunho] = useState<Rascunho>(() => paraRascunho(config));
  const [confirmando, setConfirmando] = useState<null | 'salvar' | 'restaurar'>(null);

  // Quando a configuração salva muda (carregou, salvou, restaurou), o rascunho a acompanha.
  useEffect(() => {
    setRascunho(paraRascunho(config));
  }, [config]);

  const valores = useMemo(() => converter(rascunho), [rascunho]);
  const erros = useMemo(() => validarConfig(valores as Partial<ConfigRegras>), [valores]);
  const mudou = useMemo(
    () => (Object.keys(rascunho) as ChaveConfig[]).filter((k) => valores[k] !== config[k]),
    [rascunho, valores, config],
  );
  const mudouSensivel = mudou.filter((k) => CHAVES_COM_CONFIRMACAO.includes(k));
  const temErro = Object.keys(erros).length > 0;
  const mudancasTexto = mudouSensivel.map(
    (k) => `${NOME_DA_CHAVE[k]}: ${config[k]} → ${valores[k]}`,
  );

  function definir(chave: ChaveConfig, texto: string) {
    setRascunho((r) => ({ ...r, [chave]: texto }));
  }

  function mensagem(e: unknown): string {
    return e instanceof ApiError ? e.message : 'Não foi possível salvar';
  }

  function executarSalvar(frase?: string) {
    const payload = Object.fromEntries(mudou.map((k) => [k, valores[k]])) as Partial<ConfigRegras>;
    salvar.mutate(
      { valores: payload, confirmacao: frase },
      {
        onSuccess: () => {
          toast.success('Regras salvas');
          setConfirmando(null);
        },
        onError: (e) => toast.error(mensagem(e)),
      },
    );
  }

  function aoSalvar() {
    if (mudouSensivel.length > 0) setConfirmando('salvar');
    else executarSalvar();
  }

  function executarRestaurar(frase: string) {
    restaurar.mutate(frase, {
      onSuccess: () => {
        toast.success('Regras voltaram ao padrão');
        setConfirmando(null);
      },
      onError: (e) => toast.error(mensagem(e)),
    });
  }

  const ocupado = salvar.isPending || restaurar.isPending;
  const igualAoPadrao = (Object.keys(padroes) as ChaveConfig[]).every((k) => config[k] === padroes[k]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-2 rounded-lg border border-accent/25 bg-accent/[0.04] p-3">
        <Clock size={14} className="mt-0.5 shrink-0 text-accent" />
        <div className="flex flex-col">
          <span className="text-[0.71875rem] font-bold text-text">Regras do sistema</span>
          <span className="text-[0.625rem] leading-snug text-text-sec">
            Ajuste os limites que o sistema usa para classificar pneus, avisar prazos e cuidar do banco.
            As mudanças valem para todas as telas e alertas assim que forem salvas.
            {isError && ' Não foi possível carregar as regras salvas: mostrando os valores padrão.'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {GRUPOS.map((g) => (
          <ConfigCard key={g.titulo} icone={g.icone} titulo={g.titulo} descricao={g.descricao} cor={g.cor}>
            <div className="flex flex-col gap-3">
              {g.campos.map((c) => (
                <label key={c.chave} className="flex flex-col gap-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-[0.6875rem] font-semibold text-text">{c.label}</span>
                    <span className="text-[0.59375rem] text-text-ter">padrão: {padroes[c.chave]} {c.unidade}</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <input
                      type="number"
                      inputMode="decimal"
                      step={c.passo}
                      value={rascunho[c.chave]}
                      onChange={(e) => definir(c.chave, e.target.value)}
                      disabled={isLoading}
                      className={cn(
                        'w-28 rounded border bg-card px-2 py-1 text-[0.75rem] text-text outline-none',
                        erros[c.chave] ? 'border-d' : 'border-border focus:border-accent',
                        mudou.includes(c.chave) && !erros[c.chave] && 'border-accent/60',
                      )}
                    />
                    <span className="text-[0.65625rem] text-text-sec">{c.unidade}</span>
                  </span>
                  {erros[c.chave] ? (
                    <span className="text-[0.625rem] text-d">{erros[c.chave]}</span>
                  ) : (
                    <span className="text-[0.59375rem] leading-snug text-text-ter">{c.ajuda}</span>
                  )}
                </label>
              ))}
            </div>
          </ConfigCard>
        ))}

        <ConfigCard icone={Clock} titulo="Fuso horário" descricao="Define o que é 'hoje' nos prazos e alertas" cor="accent">
          <label className="flex flex-col gap-1">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-[0.6875rem] font-semibold text-text">Fuso da operação</span>
              <span className="text-[0.59375rem] text-text-ter">padrão: {padroes.fuso_horario}</span>
            </span>
            <select
              value={rascunho.fuso_horario}
              onChange={(e) => definir('fuso_horario', e.target.value)}
              className="w-full max-w-xs rounded border border-border bg-card px-2 py-1 text-[0.75rem] text-text outline-none focus:border-accent"
            >
              {!FUSOS.includes(rascunho.fuso_horario) && (
                <option value={rascunho.fuso_horario}>{rascunho.fuso_horario}</option>
              )}
              {FUSOS.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            {erros.fuso_horario && <span className="text-[0.625rem] text-d">{erros.fuso_horario}</span>}
          </label>
        </ConfigCard>
      </div>

      {/* Barra de ações */}
      <div className="sticky bottom-2 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 shadow-md">
        <span className="text-[0.65625rem] text-text-sec">
          {temErro
            ? 'Corrija os campos em vermelho para salvar.'
            : mudou.length > 0
              ? `${mudou.length} alteração${mudou.length > 1 ? 'ões' : ''} não salva${mudou.length > 1 ? 's' : ''}`
              : 'Nenhuma alteração pendente.'}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmando('restaurar')}
            disabled={ocupado || igualAoPadrao}
            className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[0.65625rem] font-semibold text-text-sec transition hover:bg-hover disabled:opacity-40"
          >
            <RotateCcw size={12} /> Restaurar padrões
          </button>
          <button
            type="button"
            onClick={() => setRascunho(paraRascunho(config))}
            disabled={ocupado || mudou.length === 0}
            className="rounded-md border border-border px-2.5 py-1.5 text-[0.65625rem] font-semibold text-text-sec transition hover:bg-hover disabled:opacity-40"
          >
            Descartar
          </button>
          <button
            type="button"
            onClick={aoSalvar}
            disabled={ocupado || temErro || mudou.length === 0}
            className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-[0.65625rem] font-semibold text-white transition hover:bg-accent-hover disabled:opacity-40"
          >
            <Save size={12} /> Salvar alterações
          </button>
        </div>
      </div>

      <ConfirmacaoFrase
        aberto={confirmando === 'salvar'}
        titulo="Confirmar alteração de regra"
        subtitulo="Esta alteração muda o que o sistema considera antigo e como os alertas são calculados."
        mudancas={mudancasTexto}
        carregando={salvar.isPending}
        onConfirmar={executarSalvar}
        onCancelar={() => setConfirmando(null)}
      />
      <ConfirmacaoFrase
        aberto={confirmando === 'restaurar'}
        titulo="Restaurar todas as regras ao padrão"
        mudancas={(Object.keys(padroes) as ChaveConfig[])
          .filter((k) => config[k] !== padroes[k])
          .map((k) => `${NOME_DA_CHAVE[k]}: ${config[k]} → ${padroes[k]}`)}
        carregando={restaurar.isPending}
        onConfirmar={executarRestaurar}
        onCancelar={() => setConfirmando(null)}
      />
    </div>
  );
}
