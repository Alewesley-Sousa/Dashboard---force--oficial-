import { Check, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Mostra o tamanho mínimo e ensina a fazer uma senha forte: frases longas vencem símbolos. */
export function RequisitosSenha({ senha, minimo }: { senha: string; minimo: number }) {
  const ok = senha.length >= minimo;
  return (
    <div className="flex flex-col gap-1.5 text-xs" aria-label="Requisitos da senha">
      <p className={cn('flex items-center gap-1.5', ok ? 'text-green-600' : 'text-text-sec')}>
        {ok ? <Check size={13} /> : <Circle size={13} />}
        Pelo menos {minimo} caracteres ({Math.min(senha.length, 999)} digitados)
      </p>
      <p className="text-text-sec">
        Dica: junte 3 ou 4 palavras que só você liga (ex.: <em>cavalo azul bateria grampo</em>). É mais forte e mais fácil de lembrar
        que trocar letras por símbolos. Evite nomes, datas e senhas comuns.
      </p>
    </div>
  );
}
