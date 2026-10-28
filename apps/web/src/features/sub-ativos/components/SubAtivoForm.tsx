import {
  WizardForm,
  FieldText,
  FieldTextarea,
  FieldCombobox,
  FieldClassSelector,
  FieldSwitch,
  FieldCodigoPreview,
  type Etapa,
} from '@/components/form';
import {
  STATUS_SUB_ATIVO,
  TIPOS_SUB_ATIVO,
  MARCAS_SUB_ATIVO,
  MODELOS_SUB_ATIVO,
  uniq,
} from '@/lib/constantes';
import {
  useOpcoesSubAtivos,
  useProximoCodigoSubAtivo,
  verificarAtivoPai,
} from '../hooks/useSubAtivos';
import { SubAtivoCreateSchema, SubAtivoUpdateSchema } from '@force/shared';
import type { SubAtivoResponse } from '../hooks/useSubAtivosMutations';

type Props = {
  aberto: boolean;
  modo: 'criar' | 'editar';
  dadosIniciais?: SubAtivoResponse | null;
  onFechar: () => void;
  onSalvar: (dados: Record<string, unknown>) => Promise<void>;
};

function prepararIniciais(
  s: SubAtivoResponse | null | undefined,
): Record<string, unknown> | undefined {
  if (!s) return undefined;
  return {
    ativo_pai: s.ativo_pai_codigo,
    tipo: s.tipo ?? '',
    numero_serie: s.numero_serie ?? '',
    marca: s.marca ?? '',
    modelo: s.modelo ?? '',
    status: s.status ?? '',
    observacoes: s.observacoes ?? '',
    classe: s.classe,
    disponivel: s.disponivel,
  };
}

export function SubAtivoForm({
  aberto,
  modo,
  dadosIniciais,
  onFechar,
  onSalvar,
}: Props) {
  const schema = modo === 'criar' ? SubAtivoCreateSchema : SubAtivoUpdateSchema;
  const ehEdicao = modo === 'editar';

  const { data: opcoes } = useOpcoesSubAtivos();

  // Listas: JSON padrão + valores já usados (backend)
  const tiposSugeridos = uniq([
    ...TIPOS_SUB_ATIVO,
    ...(opcoes?.tipos ?? []),
  ]);
  const marcasSugeridas = uniq([
    ...MARCAS_SUB_ATIVO,
    ...(opcoes?.marcas ?? []),
  ]);
  const modelosSugeridos = uniq([
    ...MODELOS_SUB_ATIVO,
    ...(opcoes?.modelos ?? []),
  ]);
  const statusSugeridos = uniq([...STATUS_SUB_ATIVO]);

  // Combobox de ativo pai: "VP0001 — SAT-1D26 (CAV1) · SPS"
  const ativosSugeridos = (opcoes?.ativos ?? []).map((a) => {
    const partes = [a.codigo];
    if (a.placa) partes.push(a.placa);
    if (a.contrato) partes.push(`· ${a.contrato}`);
    return partes.join(' — ');
  });

  const etapas: Etapa[] = [
    {
      id: 'identificacao',
      titulo: 'Identificação',
      descricao: ehEdicao
        ? 'O código e o ativo pai não podem ser alterados após a criação.'
        : 'Escolha o ativo pai e o tipo de sub-ativo. O código é gerado automaticamente.',
      obrigatoria: true,
      campos: ehEdicao ? ['tipo'] : ['ativo_pai', 'tipo'],
      conteudo: (d, set, err) => (
        <>
          {ehEdicao ? (
            <FieldCodigoPreview
              label="Código do sub-ativo"
              codigo={dadosIniciais?.codigo}
              helpText="O código é imutável após a criação."
            />
          ) : (
            <CodigoPreview onError={err.codigo} />
          )}

          {ehEdicao ? (
            <FieldCodigoPreview
              label="Ativo pai"
              codigo={dadosIniciais?.ativo_pai_codigo}
              helpText="O vínculo com o ativo pai é imutável após a criação."
            />
          ) : (
            <FieldCombobox
              label="Ativo pai"
              value={String(d.ativo_pai ?? '')}
              onChange={(v) => {
                const codigo = v.split(' — ')[0].trim();
                set('ativo_pai', codigo);
              }}
              opcoes={ativosSugeridos}
              erro={err.ativo_pai}
              obrigatorio
              permitirCriar={false}
              placeholder="Buscar ativo existente..."
              helpText="Digite para filtrar. Só é possível escolher ativos já cadastrados."
            />
          )}

          <FieldCombobox
            label="Tipo de sub-ativo"
            value={String(d.tipo ?? '')}
            onChange={(v) => set('tipo', v)}
            opcoes={tiposSugeridos}
            erro={err.tipo}
            obrigatorio
            labelCriar="Criar tipo"
            helpText="Ex.: Rádio, Cadeira móvel, Cone, Notebook..."
          />
        </>
      ),
      validarEtapa: ehEdicao
        ? undefined
        : async (d) => {
            const codigo = String(d.ativo_pai ?? '').trim();
            if (!codigo) return { ativo_pai: 'Selecione um ativo pai' };

            const ativo = await verificarAtivoPai(codigo);
            if (!ativo) {
              return {
                ativo_pai: `Ativo "${codigo}" não existe ou está na lixeira. Verifique o código.`,
              };
            }
            return null;
          },
    },
    {
      id: 'detalhes',
      titulo: 'Detalhes e estado',
      descricao:
        'Informações técnicas e estado físico do sub-ativo. Todos opcionais.',
      obrigatoria: false,
      campos: [
        'numero_serie',
        'marca',
        'modelo',
        'status',
        'observacoes',
        'classe',
        'disponivel',
      ],
      conteudo: (d, set, err) => (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldText
              label="Número de série"
              value={String(d.numero_serie ?? '')}
              onChange={(v) => set('numero_serie', v)}
              erro={err.numero_serie}
              placeholder="Opcional"
              helpText="Se não tiver, deixe em branco."
            />
            <FieldCombobox
              label="Marca"
              value={String(d.marca ?? '')}
              onChange={(v) => set('marca', v)}
              opcoes={marcasSugeridas}
              erro={err.marca}
              labelCriar="Criar marca"
              helpText="Digite para filtrar ou criar uma marca nova."
            />
          </div>

          <FieldCombobox
            label="Modelo"
            value={String(d.modelo ?? '')}
            onChange={(v) => set('modelo', v)}
            opcoes={modelosSugeridos}
            erro={err.modelo}
            labelCriar="Criar modelo"
            helpText="Digite para filtrar ou criar um modelo novo."
          />

          <FieldCombobox
            label="Status físico"
            value={String(d.status ?? '')}
            onChange={(v) => set('status', v)}
            opcoes={statusSugeridos}
            erro={err.status}
            labelCriar="Criar status"
            helpText="Desgastado, Conservado, Bom estado, Ótimo estado, Novo, Usado..."
          />

          <FieldClassSelector
            label="Classe do sub-ativo"
            value={(d.classe as 'A' | 'B' | 'C' | 'D' | 'ND') ?? 'ND'}
            onChange={(v) => set('classe', v)}
            erro={err.classe}
            obrigatorio
            helpText="A, B, C, D ou N/D. Mesma lógica dos ativos."
          />

          <FieldSwitch
            label="Disponibilidade"
            value={Boolean(d.disponivel ?? true)}
            onChange={(v) => set('disponivel', v)}
            erro={err.disponivel}
            labelLigado="Disponível para uso"
            labelDesligado="Indisponível"
            descricaoLigado="O sub-ativo está operacional."
            descricaoDesligado="O sub-ativo está quebrado, em manutenção ou baixado."
          />

          <FieldTextarea
            label="Observações / Localização"
            value={String(d.observacoes ?? '')}
            onChange={(v) => set('observacoes', v)}
            erro={err.observacoes}
            placeholder="Lado passageiro (inferior), Guardadas próximo a TV..."
            rows={3}
            helpText="Localização física ou detalhes relevantes do item."
          />
        </>
      ),
    },
  ];

  return (
    <WizardForm
      titulo="sub-ativo"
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

/* Sub-componente: busca o próximo código */
function CodigoPreview({ onError }: { onError?: string }) {
  const { data, isLoading } = useProximoCodigoSubAtivo();
  return (
    <FieldCodigoPreview
      label="Código do sub-ativo"
      codigo={data?.codigo}
      carregando={isLoading}
      erro={onError}
      helpText="Prévia do próximo código (SAPxxxx)."
    />
  );
}