import { useAssets } from '@/hooks/useAssets';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function App() {
  const { data, isLoading, error } = useAssets();

  if (isLoading) return <p className="p-6">Carregando…</p>;
  if (error) return <p className="p-6 text-red-600">Erro: {String(error)}</p>;

  return (
    <main className="p-6 space-y-4">
      <h1 className="text-2xl font-bold">Assets ({data?.length ?? 0})</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.map((asset) => (
          <Card key={asset.id}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{asset.name}</span>
                <Badge variant={asset.status === 'ativo' ? 'default' : 'secondary'}>
                  {asset.status}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Contrato: {asset.contractId}
              </p>
              <p className="text-lg font-semibold">
                R$ {(asset.value / 100).toLocaleString('pt-BR', {
                  minimumFractionDigits: 2,
                })}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}