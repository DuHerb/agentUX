'use server'

import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireAuth } from '../lib/auth.server';
import { db } from '../../db/index';
import {
  createList,
  getListsByUserId,
  getListById,
  updateList,
  deleteList,
  reorderLists,
} from '../../db/queries/lists';
import {
  createItem,
  getItemsByListId,
  updateItem,
  deleteItem,
  toggleItem,
  reorderItems,
} from '../../db/queries/items';

// ── List Server Functions ─────────────────────────────────────────────────────

export const getListsFn = createServerFn().handler(async () => {
  const userId = await requireAuth();
  return getListsByUserId(db, userId);
});

export const getListItemsFn = createServerFn()
  .inputValidator(z.object({ listId: z.string() }))
  .handler(async ({ data }) => {
    await requireAuth();
    return getItemsByListId(db, data.listId);
  });

export const createListFn = createServerFn()
  .inputValidator(
    z.object({
      name: z.string().min(1),
      color: z.string().optional(),
      icon: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const userId = await requireAuth();
    return createList(db, { userId, ...data });
  });

export const updateListFn = createServerFn()
  .inputValidator(
    z.object({
      id: z.string(),
      name: z.string().optional(),
      color: z.string().optional(),
      icon: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireAuth();
    const { id, ...rest } = data;
    return updateList(db, id, rest);
  });

export const deleteListFn = createServerFn()
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    await requireAuth();
    await deleteList(db, data.id);
    return { success: true };
  });

export const reorderListsFn = createServerFn()
  .inputValidator(z.object({ orderedIds: z.array(z.string()) }))
  .handler(async ({ data }) => {
    const userId = await requireAuth();
    await reorderLists(db, userId, data.orderedIds);
    return { success: true };
  });

// ── Item Server Functions ─────────────────────────────────────────────────────

export const createItemFn = createServerFn()
  .inputValidator(
    z.object({
      listId: z.string(),
      text: z.string().min(1),
      note: z.string().optional(),
      quantity: z.number().int().positive().optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireAuth();
    return createItem(db, data);
  });

export const updateItemFn = createServerFn()
  .inputValidator(
    z.object({
      id: z.string(),
      text: z.string().optional(),
      note: z.string().optional(),
      quantity: z.number().int().positive().optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireAuth();
    const { id, ...rest } = data;
    return updateItem(db, id, rest);
  });

export const deleteItemFn = createServerFn()
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    await requireAuth();
    await deleteItem(db, data.id);
    return { success: true };
  });

export const toggleItemFn = createServerFn()
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    await requireAuth();
    return toggleItem(db, data.id);
  });

export const reorderItemsFn = createServerFn()
  .inputValidator(
    z.object({
      listId: z.string(),
      orderedIds: z.array(z.string()),
    }),
  )
  .handler(async ({ data }) => {
    await requireAuth();
    await reorderItems(db, data.listId, data.orderedIds);
    return { success: true };
  });
