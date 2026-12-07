import { useState } from 'react';
import { Pagination } from '@/components/ui/Pagination';
import { CLASSE_CAMPO } from '@/features/auth/components/CartaoAcesso';
import { Download, ShieldCheck } from 'lucide-react';
import { useAuditoria, urlExportacao, useVerificarIntegridade, type EventoAuditoria, type FiltrosAuditoria } from '../hooks/useAuditoria';

const EVENTOS: Array<{ id: '' | EventoAuditoria; label: string }> = [
  { id: '', label: 'Todos os eventos' },
  { id: 'requisicao', label: 'Alterações' },
  { id: 'login', label: 'Entradas' },
  { id: 'login_falhou', label: 'Falhas de login' },
  { id: 'logout', label: 'Saídas' },
  { id: 'senha_alterada', label: 'Trocas de senha' },
  { id: 'acesso_negado', label: 'Acessos negados' },
  { id: 'exportacao', label: 'Exportações' },
  { id: 'limpeza', label: 'Limpezas automáticas' },
];

function quando(v: string) {
  return new Date(v.replace(' ', 'T') + 'Z').toLocaleString('pt-BR');
}

function Resultado({ status }: { status: number | null }) {
  if (status === null) return <span className="text-text-sec">—</span>;
  const ok = status < 400;
  return <span className={ok ? 'text-green-600' : 'text-red-500'}>{ok ? 'Sucesso' : `Falhou (${status})`}</span>;
}

const INICIAL: FiltrosAuditoria = { usuario: '', evento: '', busca: '', de: '', ate: '', pagina: 1, porPagina: 50 };

export function AuditoriaPage() {
  const [filtros, setFiltros] = useState<FiltrosAuditoria>(INICIAL);
  const { data, isPending, isError, error } = useAuditoria(filtros);
  const integridade = useVerificarIntegridade();

  // Qualquer mudança de filtro volta para a primeira página.
  function mudar(p: Partial<FiltrosAuditoria>) {
    setFiltros((f) => ({ ...f, pagina: 1, ...p }));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-text">Auditoria</h1>
          <p className="text-sm text-text-sec">Quem fez o quê, quando, de onde e se deu certo.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => integridade.mutate()}
            disabled={integridade.isPending}
            className="flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm text-text hover:bg-hover disabled:opacity-50"
          >
            <ShieldCheck size={15} /> {integridade.isPending ? 'Verificando…' : 'Verificar integridade'}
          </button>
          <a
            href={urlExportacao(filtros)}
            className="flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm text-text hover:bg-hover"
          >
            <Download size={15} /> Exportar CSV
          </a>
        </div>
      </div>

      {integridade.isError && <p className="text-sm text-red-500">{integridade.error.message}</p>}
      {integridade.data && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${integridade.data.ok ? 'border-green-500/40 bg-green-500/10 text-text' : 'border-red-500/40 bg-red-500/10 text-text'}`}
        >
          {integridade.data.ok ? (
            <>
              <strong>Registros íntegros.</strong> {integridade.data.verificados} verificados; nenhum foi alterado ou removido do meio da sequência.
            </>
          ) : (
            <>
              <strong>Atenção: a sequência foi quebrada no registro #{integridade.data.quebra_em}.</strong> {integridade.data.motivo}. Alguém pode ter mexido direto no banco.
            </>
          )}
          <span className="mt-1 block text-xs text-text-sec">
            {integridade.data.total} registros guardados
            {integridade.data.mais_antigo ? `, o mais antigo de ${quando(integridade.data.mais_antigo)}` : ''}.{' '}
            {integridade.data.retencao_dias > 0
              ? `Mantidos por ${integridade.data.retencao_dias} dias (Configurações → Regras).`
              : 'Retenção ilimitada.'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <input className={CLASSE_CAMPO} placeholder="Usuário" value={filtros.usuario} onChange={(e) => mudar({ usuario: e.target.value })} />
        <select className={CLASSE_CAMPO} value={filtros.evento} onChange={(e) => mudar({ evento: e.target.value as FiltrosAuditoria['evento'] })}>
          {EVENTOS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
        </select>
        <input className={CLASSE_CAMPO} placeholder="Buscar no resumo" value={filtros.busca} onChange={(e) => mudar({ busca: e.target.value })} />
        <input className={CLASSE_CAMPO} type="date" aria-label="De" value={filtros.de} onChange={(e) => mudar({ de: e.target.value })} />
        <input className={CLASSE_CAMPO} type="date" aria-label="Até" value={filtros.ate} onChange={(e) => mudar({ ate: e.target.value })} />
      </div>

      {isPending && <p className="text-sm text-text-sec">Carregando…</p>}
      {isError && <p className="text-sm text-red-500">{error.message}</p>}

      {data && (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <ul className="divide-y divide-border-sub md:hidden">
            {data.itens.length === 0 && <li className="px-3 py-6 text-center text-sm text-text-sec">Nada encontrado com esses filtros.</li>}
            {data.itens.map((i) => (
              <li key={i.id} className="flex flex-col gap-0.5 px-3 py-2.5 text-sm">
                <span className="text-text">{i.resumo}</span>
                <span className="flex flex-wrap items-center gap-x-2 text-xs text-text-sec">
                  <span className="font-mono">{i.usuario_login ?? '—'}</span>
                  <span>{quando(i.quando)}</span>
                  <Resultado status={i.status} />
                  {i.ip && <span className="font-mono">{i.ip}</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs text-text-sec">
                <tr>
                  <th className="px-3 py-2">Quando</th>
                  <th className="px-3 py-2">Usuário</th>
                  <th className="px-3 py-2">O que aconteceu</th>
                  <th className="px-3 py-2">Resultado</th>
                  <th className="px-3 py-2">IP</th>
                </tr>
              </thead>
              <tbody>
                {data.itens.length === 0 && (
                  <tr><td colSpan={5} className="px-3 py-6 text-center text-text-sec">Nada encontrado com esses filtros.</td></tr>
                )}
                {data.itens.map((i) => (
                  <tr key={i.id} className="border-b border-border-sub last:border-0">
                    <td className="whitespace-nowrap px-3 py-2 text-text-sec">{quando(i.quando)}</td>
                    <td className="px-3 py-2 font-mono text-xs">{i.usuario_login ?? '—'}</td>
                    <td className="px-3 py-2">{i.resumo}</td>
                    <td className="whitespace-nowrap px-3 py-2"><Resultado status={i.status} /></td>
                    <td className="px-3 py-2 font-mono text-xs text-text-sec">{i.ip ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={data.pagina}
            pageSize={data.porPagina}
            total={data.total}
            onPageChange={(pagina) => setFiltros((f) => ({ ...f, pagina }))}
            onPageSizeChange={(porPagina) => mudar({ porPagina })}
          />
        </div>
      )}
    </div>
  );
}
