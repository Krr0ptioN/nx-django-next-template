import { useQuery } from '@tanstack/react-query';
import { getItems } from '../api';

export function useItemsQuery() {
  return useQuery({
    queryKey: ['example', 'items'],
    queryFn: ({ signal }) => getItems(signal),
  });
}
