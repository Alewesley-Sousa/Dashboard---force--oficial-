import { SeletorLista } from '@/components/ui/SeletorLista';
import { ABAS, type Aba } from './abas-config';

type Props = {
  valor: Aba;
  onChange: (aba: Aba) => void;
};

/** Seletor de seção das Configurações para telas abaixo de `lg`. */
export function SeletorAba({ valor, onChange }: Props) {
  return (
    <SeletorLista
      opcoes={ABAS}
      valor={valor}
      onChange={onChange}
      ariaLabel="Seção das configurações"
      className="lg:hidden"
    />
  );
}
