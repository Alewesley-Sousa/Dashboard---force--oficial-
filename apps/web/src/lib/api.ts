export type Asset = {
  id: string;
  contractId: string;
  name: string;
  value: number;
  status: string;
  createdAt: string;
};

export async function fetchAssets(): Promise<Asset[]> {
  const res = await fetch('/api/assets');
  if (!res.ok) throw new Error(`Erro ao buscar assets: ${res.status}`);
  const json = (await res.json()) as { data: Asset[] };
  return json.data;
}