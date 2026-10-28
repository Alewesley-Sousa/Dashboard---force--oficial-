import {
  WizardForm,
  FieldText,
  FieldTextarea,
  FieldCombobox,
  FieldNumber,
  FieldClassSelector,
  FieldSwitch,
  FieldToggleGroup,
  FieldCodigoPreview,
  type Etapa,
} from '@/components/form';
import {
  CONTRATOS,
  TIPOS_ATIVO,
  STATUS_ATIVO,
  uniq,
} from '@/lib/constantes';
import { useOpcoesAtivos, useProximoCodigoAtivo, type TipoPosse } from '../hooks/useAtivos';
import { AtivoCreateSchema, AtivoUpdateSchema } from '@force/shared';
import type { AtivoResponse } from '../hooks/useAtivosMutations';
import { Building2, Truck } from 'lucide-react';

type Props = {
  aberto: boolean;
  modo: 'criar' | 'editar';
  dadosIniciais?: AtivoResponse | null;
  onFechar: () => void;
  onSalvar: (dados: Record<string, unknown>) => Promise<void>;
};

function prepararIniciais(
  a: AtivoResponse | null | undefined,
): Record<string, unknown> | undefined {
  if (!a) return undefined;
  return {
    tipo_posse: a.tipo_posse ?? 'proprio',
    placa: a.placa ?? '',
    contrato: a.contrato ?? '',
    tipo: a.tipo ?? '',
    chassi: a.chassi ?? '',
    marca: a.marca ?? '',
    modelo: a.modelo ?? '',
    ano: a.ano ?? undefined,
    titular: a.titular ?? '',
    status: a.status ?? '',
    classe: a.classe,
    pendencias_abertas: a.pendencias_abertas ?? '',
    link_checklist: a.link_checklist ?? '',
    disponivel: a.disponivel,
  };
}

export function AtivoForm({
  aberto,
  modo,
  dadosIniciais,
  onFechar,
  onSalvar,
}: Props) {
  const schema = modo === 'criar' ? AtivoCreateSchema : AtivoUpdateSchema;
  const ehEdicao = modo === 'editar';

  const { data: opcoesDinamicas } = useOpcoesAtivos();

  const contratosSugeridos = uniq([
    ...CONTRATOS,
    ...(opcoesDinamicas?.contratos ?? []),
  ]);
  const tiposSugeridos = uniq([
    ...TIPOS_ATIVO,
    ...(opcoesDinamicas?.tipos ?? []),
  ]);
  const statusSugeridos = uniq([
    ...STATUS_ATIVO,
    ...(opcoesDinamicas?.status ?? []),
  ]);

  // Para o preview do código, precisamos saber o tipo_posse atual.
  // Como o wizard guarda o state internamente, usamos um ref via callback
  // para capturar o valor sempre que ele mudar.
  // Estratégia: expor o tipo_posse atual via um estado espelho no form.
  // O wizard é controlado — podemos ler do state com um pequeno hack:
  // cada render do campo `codigo` também chama o hook com o tipo_posse atual.
  // Como o WizardForm gerencia o state, fazemos o hook no conteúdo do campo.
  //
  // Solução: criar um subcomponente <CodigoPreview> que chama o hook.

  const etapas: Etapa[] = [
    {
      id: 'identificacao',
      titulo: 'Identificação',
      descricao: ehEdicao
        ? 'O código não pode ser alterado depois de criado.'
        : 'Escolha o tipo de posse e o código será gerado automaticamente.',
      obrigatoria: true,
      campos: ehEdicao
        ? ['contrato', 'tipo']
        : ['tipo_posse', 'contrato', 'tipo'],
      conteudo: (d, set, err) => {
        const tipoPosseAtual = (d.tipo_posse as TipoPosse | undefined) ?? 'proprio';
        return (
          <>
            {ehEdicao ? (
              <FieldCodigoPreview
                label="Código do ativo"
                codigo={dadosIniciais?.codigo}
                helpText="O código é imutável após a criação."
              />
            ) : (
              <CodigoPreview
                tipoPosse={tipoPosseAtual}
                onError={err.codigo}
              />
            )}

            {!ehEdicao && (
              <FieldToggleGroup<TipoPosse>
                label="Tipo de posse"
                value={tipoPosseAtual}
                onChange={(v) => set('tipo_posse', v)}
                opcoes={[
                  {
                    valor: 'proprio',
                    label: 'Próprio',
                    descricao: 'Veículo da frota (VP)',
                    icone: <Building2 size={13} />,
                  },
                  {
                    valor: 'terceirizado',
                    label: 'Terceirizado',
                    descricao: 'Locado/terceiro (VT)',
                    icone: <Truck size={13} />,
                  },
                ]}
                erro={err.tipo_posse}
                obrigatorio
                helpText="Altera o prefixo do código (VP vs VT)."
              />
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldCombobox
                label="Contrato"
                value={String(d.contrato ?? '')}
                onChange={(v) => set('contrato', v)}
                opcoes={contratosSugeridos}
                erro={err.contrato}
                obrigatorio
                labelCriar="Criar contrato"
                helpText="Digite para criar um novo contrato."
              />
              <FieldCombobox
                label="Tipo"
                value={String(d.tipo ?? '')}
                onChange={(v) => set('tipo', v)}
                opcoes={tiposSugeridos}
                erro={err.tipo}
                obrigatorio
                labelCriar="Criar tipo"
                helpText="Digite para criar um tipo novo."
              />
            </div>

            <FieldText
              label="Placa"
              value={String(d.placa ?? '')}
              onChange={(v) => set('placa', v)}
              erro={err.placa}
              placeholder="ABC-1D23"
              helpText="Placa do veículo como aparece no Detran."
            />
          </>
        );
      },
    },
    {
      id: 'detalhes',
      titulo: 'Detalhes técnicos',
      descricao:
        'Informações do cadastro que não são obrigatórias, mas ajudam a compor o histórico do ativo.',
      obrigatoria: false,
      campos: ['chassi', 'marca', 'modelo', 'ano', 'titular', 'status'],
      conteudo: (d, set, err) => (
        <>
          <FieldText
            label="Chassi"
            value={String(d.chassi ?? '')}
            onChange={(v) => set('chassi', v)}
            erro={err.chassi}
            placeholder="9A9CC2553NLDJ5048"
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldText
              label="Marca"
              value={String(d.marca ?? '')}
              onChange={(v) => set('marca', v)}
              erro={err.marca}
              placeholder="WOLKSWAGEN"
            />
            <FieldText
              label="Modelo"
              value={String(d.modelo ?? '')}
              onChange={(v) => set('modelo', v)}
              erro={err.modelo}
              placeholder="19.360 CTC 4X2"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldNumber
              label="Ano"
              value={typeof d.ano === 'number' ? d.ano : undefined}
              onChange={(v) => set('ano', v ?? undefined)}
              erro={err.ano}
              min={1900}
              max={2100}
              placeholder="2022"
            />
            <FieldText
              label="Titular"
              value={String(d.titular ?? '')}
              onChange={(v) => set('titular', v)}
              erro={err.titular}
              placeholder="Staff, Movida, Force..."
            />
          </div>
          <FieldCombobox
            label="Status patrimonial"
            value={String(d.status ?? '')}
            onChange={(v) => set('status', v)}
            opcoes={statusSugeridos}
            erro={err.status}
            labelCriar="Criar status"
            helpText="Alienado, Locado, Em manutenção, etc."
          />
        </>
      ),
    },
    {
      id: 'operacional',
      titulo: 'Operacional',
      descricao:
        'Situação atual do ativo no dashboard. A classe e a disponibilidade impactam diretamente nos gráficos.',
      obrigatoria: false,
      campos: ['classe', 'disponivel', 'pendencias_abertas', 'link_checklist'],
      conteudo: (d, set, err) => (
        <>
          <FieldClassSelector
            label="Classe do ativo"
            value={(d.classe as 'A' | 'B' | 'C' | 'D' | 'ND') ?? 'ND'}
            onChange={(v) => set('classe', v)}
            erro={err.classe}
            obrigatorio
            helpText="A, B, C, D ou N/D. Define a prioridade no dashboard e nos Top 7."
          />

          <FieldSwitch
            label="Disponibilidade"
            value={Boolean(d.disponivel ?? true)}
            onChange={(v) => set('disponivel', v)}
            erro={err.disponivel}
            labelLigado="Disponível para uso"
            labelDesligado="Indisponível"
            descricaoLigado="O ativo está em operação normal."
            descricaoDesligado="O ativo está parado, em manutenção ou baixado."
          />

          <FieldTextarea
            label="Pendências abertas"
            value={String(d.pendencias_abertas ?? '')}
            onChange={(v) => set('pendencias_abertas', v)}
            erro={err.pendencias_abertas}
            placeholder="Botão do vidro lado motorista sem funcionar..."
            rows={3}
            helpText="Resumo do que está pendente. Aparece na tabela Top 7 e no inspector."
          />

          <FieldText
            label="Link do checklist"
            value={String(d.link_checklist ?? '')}
            onChange={(v) => set('link_checklist', v)}
            erro={err.link_checklist}
            placeholder="https://..."
            helpText="URL do checklist externo (Google Drive, Dropbox, etc)."
          />
        </>
      ),
    },
  ];

  return (
    <WizardForm
      titulo="ativo"
      etapas={etapas}
      schema={schema}
      dadosIniciais={prepararIniciais(dadosIniciais)}
      aberto={aberto}
      onFechar={onFechar}
      onSalvar={onSalvar}
      modo={modo}
    />
  );
}

/* Sub-componente: chama o hook de próximo código com base no tipo_posse atual */
function CodigoPreview({
  tipoPosse,
  onError,
}: {
  tipoPosse: TipoPosse;
  onError?: string;
}) {
  const { data, isLoading } = useProximoCodigoAtivo(tipoPosse);

  return (
    <FieldCodigoPreview
      label="Código do ativo"
      codigo={data?.codigo}
      carregando={isLoading}
      erro={onError}
      helpText={
        tipoPosse === 'proprio'
          ? 'Prévia do próximo código próprio (VPxxxx).'
          : 'Prévia do próximo código terceirizado (VTxxxx).'
      }
    />
  );
}