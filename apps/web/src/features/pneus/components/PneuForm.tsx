import {
  WizardForm,
  FieldText,
  FieldTextarea,
  FieldNumber,
  FieldCombobox,
  FieldCodigoPreview,
  type Etapa,
} from '@/components/form';
import {
  EIXOS_PNEU,
  LADOS_PNEU,
  MARCAS_PNEU,
  MEDIDAS_PNEU,
  uniq,
} from '@/lib/constantes';
import {
  useOpcoesPneus,
  useProximoCodigoPneu,
  verificarAtivoPaiPneu,
} from '../hooks/usePneus';
import { PneuCreateSchema, PneuUpdateSchema } from '@force/shared';
import type { PneuResponse } from '../hooks/usePneusMutations';

type Props = {
  aberto: boolean;
  modo: 'criar' | 'editar';
  dadosIniciais?: PneuResponse | null;
  onFechar: () => void;
  onSalvar: (dados: Record<string, unknown>) => Promise<void>;
};

function prepararIniciais(
  p: PneuResponse | null | undefined,
): Record<string, unknown> | undefined {
  if (!p) return undefined;
  return {
    ativo_pai: p.ativo_pai_codigo ?? '',
    eixo: p.eixo ?? '',
    lado: p.lado ?? '',
    marca: p.marca ?? '',
    medida: p.medida ?? '',
    dot: p.dot ?? '',
    sulco_atual: p.sulco_atual ?? '',
    data_instalacao: p.data_instalacao ?? '',
    km_instalacao: p.km_instalacao ?? undefined,
    observacoes: p.observacoes ?? '',
  };
}

export function PneuForm({
  aberto,
  modo,
  dadosIniciais,
  onFechar,
  onSalvar,
}: Props) {
  const schema = modo === 'criar' ? PneuCreateSchema : PneuUpdateSchema;
  const ehEdicao = modo === 'editar';

  const { data: opcoes } = useOpcoesPneus();

  const ativosSugeridos = (opcoes?.ativos ?? []).map((a) => {
    const partes = [a.codigo];
    if (a.placa) partes.push(a.placa);
    if (a.contrato) partes.push(`· ${a.contrato}`);
    return partes.join(' — ');
  });

  const marcasSugeridas = uniq([...MARCAS_PNEU, ...(opcoes?.marcas ?? [])]);
  const medidasSugeridas = uniq([...MEDIDAS_PNEU, ...(opcoes?.medidas ?? [])]);
  const eixosSugeridos = uniq([...EIXOS_PNEU, ...(opcoes?.eixos ?? [])]);
  const ladosSugeridos = uniq([...LADOS_PNEU, ...(opcoes?.lados ?? [])]);

  const etapas: Etapa[] = [
    {
      id: 'identificacao',
      titulo: 'Identificação',
      descricao: ehEdicao
        ? 'O código não pode ser alterado após a criação.'
        : 'O código é gerado automaticamente. O ativo pai é opcional (pneu pode estar em estoque).',
      obrigatoria: true,
      campos: ['eixo'],
      conteudo: (d, set, err) => (
        <>
          {ehEdicao ? (
            <FieldCodigoPreview
              label="Código do pneu"
              codigo={dadosIniciais?.codigo}
              helpText="O código é imutável após a criação."
            />
          ) : (
            <CodigoPreview onError={err.codigo} />
          )}

          <FieldCombobox
            label="Ativo pai"
            value={String(d.ativo_pai ?? '')}
            onChange={(v) => {
              const codigo = v.split(' — ')[0].trim();
              set('ativo_pai', codigo);
            }}
            opcoes={ativosSugeridos}
            erro={err.ativo_pai}
            permitirCriar={false}
            placeholder="Deixe vazio se for estoque"
            helpText="Opcional. Pneu pode ficar em estoque sem vínculo com ativo."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldCombobox
              label="Eixo"
              value={String(d.eixo ?? '')}
              onChange={(v) => set('eixo', v)}
              opcoes={eixosSugeridos}
              erro={err.eixo}
              obrigatorio
              labelCriar="Criar eixo"
              helpText="Ex.: EIXO 1, Estepe, Estoque..."
            />
            <FieldCombobox
              label="Lado"
              value={String(d.lado ?? '')}
              onChange={(v) => set('lado', v)}
              opcoes={ladosSugeridos}
              erro={err.lado}
              labelCriar="Criar lado"
              helpText="Ex.: esquerdo, direito, externo, interno. Deixe vazio se for Estepe."
            />
          </div>
        </>
      ),
      validarEtapa: ehEdicao
        ? undefined
        : async (d) => {
            const codigo = String(d.ativo_pai ?? '').trim();
            if (!codigo) return null;
            const ativo = await verificarAtivoPaiPneu(codigo);
            if (!ativo) {
              return {
                ativo_pai: `Ativo "${codigo}" não existe ou está na lixeira.`,
              };
            }
            return null;
          },
    },
    {
      id: 'detalhes',
      titulo: 'Detalhes técnicos',
      descricao:
        'Informações do pneu. Todos opcionais — preencha o que tiver disponível.',
      obrigatoria: false,
      campos: [
        'marca',
        'medida',
        'dot',
        'sulco_atual',
        'data_instalacao',
        'km_instalacao',
        'observacoes',
      ],
      conteudo: (d, set, err) => (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldCombobox
              label="Marca"
              value={String(d.marca ?? '')}
              onChange={(v) => set('marca', v)}
              opcoes={marcasSugeridas}
              erro={err.marca}
              labelCriar="Criar marca"
              helpText="Goodyear, Pirelli, Michelin, XBRI..."
            />
            <FieldCombobox
              label="Medida"
              value={String(d.medida ?? '')}
              onChange={(v) => set('medida', v)}
              opcoes={medidasSugeridas}
              erro={err.medida}
              labelCriar="Criar medida"
              helpText="Ex.: 295/80 R22.5, 235/65 R16C"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldText
              label="DOT"
              value={String(d.dot ?? '')}
              onChange={(v) => set('dot', v)}
              erro={err.dot}
              placeholder="Ex.: 1226, 2922"
              helpText="Semana/ano de fabricação (4 dígitos)."
            />
            <FieldText
              label="Sulco atual (mm)"
              value={String(d.sulco_atual ?? '')}
              onChange={(v) => set('sulco_atual', v)}
              erro={err.sulco_atual}
              placeholder="Ex.: 6.0"
              helpText="Profundidade atual em milímetros."
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldText
              label="Data de instalação"
              type="date"
              value={String(d.data_instalacao ?? '')}
              onChange={(v) => set('data_instalacao', v)}
              erro={err.data_instalacao}
              helpText="Quando o pneu foi instalado no ativo atual."
            />
            <FieldNumber
              label="Km na instalação"
              value={typeof d.km_instalacao === 'number' ? d.km_instalacao : null}
              onChange={(v) => set('km_instalacao', v ?? undefined)}
              erro={err.km_instalacao}
              min={0}
              placeholder="Ex.: 45000"
              helpText="Odômetro do veículo no momento da instalação."
            />
          </div>

          <FieldTextarea
            label="Observações"
            value={String(d.observacoes ?? '')}
            onChange={(v) => set('observacoes', v)}
            erro={err.observacoes}
            placeholder="Ex.: Pneu com bolha no ombro, remanejado do VP0001..."
            rows={3}
          />
        </>
      ),
    },
  ];

  return (
    <WizardForm
      titulo="pneu"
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

function CodigoPreview({ onError }: { onError?: string }) {
  const { data, isLoading } = useProximoCodigoPneu();
  return (
    <FieldCodigoPreview
      label="Código do pneu"
      codigo={data?.codigo}
      carregando={isLoading}
      erro={onError}
      helpText="Prévia do próximo código (Pxxxx)."
    />
  );
}