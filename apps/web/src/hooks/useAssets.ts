import { useQuery } from '@tanstack/react-query';
import { fetchAssets } from '@/lib/api';

export function useAssets() {
  return useQuery({
    queryKey: ['assets'],
    queryFn: fetchAssets,
  });
}