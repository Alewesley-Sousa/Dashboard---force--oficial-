import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { CLASSE_BOTAO } from '@/features/auth/components/CartaoAcesso';

/** Mostra a senha gerada uma única vez: depois de fechar, ela não pode ser vista de novo. */
export function SenhaProvisoria({ login, senha, onFechar }: { login: string; senha: string; onFechar: () => void }) {
  const [copiada, setCopiada] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(senha);
      setCopiada(true);
    } catch {
      /* sem permissão de área de transferência: a pessoa copia manualmente */
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-base font-semibold text-text">Senha provisória de {login}</h2>
      <p className="text-sm text-text-sec">
        Passe esta senha para a pessoa. No primeiro acesso ela será obrigada a criar uma senha própria.
        <strong className="text-text"> Ela só aparece agora</strong>: se perder, gere outra.
      </p>
      <div className="flex items-center gap-2">
        <code className="flex-1 select-all break-all rounded-lg border border-border bg-subcard px-3 py-2.5 text-center font-mono text-lg tracking-wide text-text">
          {senha}
        </code>
        <button type="button" onClick={copiar} aria-label="Copiar senha" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-text-sec hover:bg-hover">
          {copiada ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
        </button>
      </div>
      <button type="button" onClick={onFechar} className={CLASSE_BOTAO}>Já anotei, fechar</button>
    </div>
  );
}
