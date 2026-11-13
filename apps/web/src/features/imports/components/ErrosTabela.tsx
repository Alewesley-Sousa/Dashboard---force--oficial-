import { AlertTriangle } from 'lucide-react';

type Erro = {
  linha: number;
  codigo?: string;
  erro: string;
};

type Props = {
  erros: Erro[];
  maxVisivel?: number;
};

export function ErrosTabela({ erros, maxVisivel = 50 }: Props) {
  if (erros.length === 0) return null;

  const visiveis = erros.slice(0, maxVisivel);
  const restantes = erros.length - visiveis.length;

  return (
    <div className="overflow-hidden rounded border border-d/20 bg-d/[0.02]">
      <div className="flex items-center gap-1.5 border-b border-d/20 bg-d/[0.06] px-2.5 py-1.5">
        <AlertTriangle size={10} className="text-d" />
        <span className="text-[0.59375rem] font-bold uppercase tracking-wider text-d">
          {erros.length} erro{erros.length !== 1 ? 's' : ''} encontrado
          {erros.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="max-h-[240px] overflow-y-auto">
        <table className="w-full border-collapse text-[0.65625rem]">
          <thead className="sticky top-0 bg-card">
            <tr className="border-b border-d/10">
              <th className="w-16 px-2 py-1 text-left text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                Linha
              </th>
              <th className="w-24 px-2 py-1 text-left text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                Código
              </th>
              <th className="px-2 py-1 text-left text-[0.5625rem] font-bold uppercase tracking-wider text-text-ter">
                Erro
              </th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map((e, i) => (
              <tr
                key={`${e.linha}-${i}`}
                className="border-b border-d/5 last:border-b-0"
              >
                <td className="px-2 py-1 font-mono text-[0.625rem] text-text-sec">
                  {e.linha}
                </td>
                <td className="px-2 py-1 font-mono text-[0.625rem] text-text">
                  {e.codigo ?? '—'}
                </td>
                <td className="px-2 py-1 text-text-sec">{e.erro}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {restantes > 0 && (
          <div className="border-t border-d/10 bg-card px-2 py-1.5 text-center text-[0.625rem] italic text-text-ter">
            ...e mais {restantes} erro{restantes !== 1 ? 's' : ''}
          </div>
        )}
      </div>
    </div>
  );
}