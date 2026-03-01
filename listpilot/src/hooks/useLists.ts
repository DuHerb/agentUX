import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getListsFn,
  getListItemsFn,
  createListFn,
  updateListFn,
  deleteListFn,
  reorderListsFn,
  createItemFn,
  updateItemFn,
  deleteItemFn,
  toggleItemFn,
  reorderItemsFn,
} from '../server/lists';

export function useLists() {
  return useQuery({
    queryKey: ['lists'],
    queryFn: () => getListsFn(),
  });
}

export function useListItems(listId: string | null) {
  return useQuery({
    queryKey: ['listItems', listId],
    queryFn: () => getListItemsFn({ data: { listId: listId! } }),
    enabled: !!listId,
  });
}

export function useCreateList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; color?: string; icon?: string }) =>
      createListFn({ data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useUpdateList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { id: string; name?: string; color?: string; icon?: string }) =>
      updateListFn({ data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useDeleteList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteListFn({ data: { id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useReorderLists() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) =>
      reorderListsFn({ data: { orderedIds } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lists'] });
    },
  });
}

export function useCreateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { listId: string; text: string; note?: string; quantity?: number }) =>
      createItemFn({ data }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['listItems', variables.listId] });
    },
  });
}

export function useUpdateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { id: string; text?: string; note?: string; quantity?: number }) =>
      updateItemFn({ data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listItems'] });
    },
  });
}

export function useDeleteItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { id: string; listId: string }) =>
      deleteItemFn({ data: { id: data.id } }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['listItems', variables.listId] });
    },
  });
}

export function useToggleItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { id: string; listId: string }) =>
      toggleItemFn({ data: { id: data.id } }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['listItems', variables.listId] });
    },
  });
}

export function useReorderItems() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { listId: string; orderedIds: string[] }) =>
      reorderItemsFn({ data }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['listItems', variables.listId] });
    },
  });
}
