import { useState } from 'react';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';
import { ROTULO_ENTIDADE_SYNC, type CamposRigidos } from '@force/shared';
import { useConfigRigidos, useSalvarRigidos } from '../hooks/useSincronizacao';
import { BOTAO, BOTAO_PRIMARIO, CARTAO, msgErro } from '../lib';
import { Esqueleto } from './Comuns';

export function PainelRigidos() {
  const { data, isLoading } = useConfigRigidos();
  const salvar = useSalvarRigidos();
  const [rascunho, setRascunho] = useState<CamposRigidos | null>(null);

  if (isLoading || !data) {
    return (
      <section className={CARTAO}>
        <Esqueleto />
      </section>
    );
  }

  const atual = rascunho ?? data.rigidos;
  const total = Object.values(atual).reduce((n, l) => n + l.length, 0);

  function alternar(ent: keyof CamposRigidos, campo: string) {
    const lista = atual[ent];
    setRascunho({ ...atual, [ent]: lista.includes(campo) ? lista.filter((c) => c !== campo) : [...lista, campo] });
  }

  function gravar() {
    if (!rascunho) return;
    salvar.mutate(rascunho, {
      onSuccess: () => {
        setRascunho(null);
        toast.success('Campos protegidos salvos');
      },
      onError: (e) => toast.error(msgErro(e)),
    });
  }

  return (
    <section className={CARTAO} aria-label="Campos protegidos">
      <header className="border-b border-border p-4">
        <p className="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-text">
          <Lock size={14} /> {total} campo(s) protegido(s)
        </p>
        <p className="mt-1 max-w-xl text-[0.75rem] text-text-sec">
          Marque os campos que <strong className="text-text">não devem mudar sozinhos</strong>. Se a planilha trouxer outro valor (no Google ou no
          envio manual), a mudança espera a sua decisão na aba Mudanças. Campos desmarcados são atualizados direto.
        </p>
      </header>

      <div className="grid gap-5 p-4 sm:grid-cols-3">
        {(Object.keys(data.opcoes) as Array<keyof CamposRigidos>).map((ent) => (
          <fieldset key={ent}>
            <legend className="mb-2 text-[0.6875rem] font-semibold uppercase tracking-wide text-text-sec">
              {ROTULO_ENTIDADE_SYNC[ent]}
            </legend>
            <div className="space-y-1.5">
              {data.opcoes[ent].map((o) => (
                <label key={o.campo} className="flex cursor-pointer items-center gap-2 text-[0.8125rem] text-text">
                  <input type="checkbox" checked={atual[ent].includes(o.campo)} onChange={() => alternar(ent, o.campo)} />
                  {o.rotulo}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      {rascunho && (
        <footer className="flex items-center justify-end gap-2 border-t border-border bg-bg/50 px-4 py-3">
          <span className="mr-auto text-[0.6875rem] text-text-sec">Alterações ainda não salvas</span>
          <button type="button" className={BOTAO} onClick={() => setRascunho(null)}>
            Descartar
          </button>
          <button type="button" className={BOTAO_PRIMARIO} disabled={salvar.isPending} onClick={gravar}>
            Salvar
          </button>
        </footer>
      )}
    </section>
  );
}
