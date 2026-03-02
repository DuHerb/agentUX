'use server'

import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireAuth } from '../lib/auth.server'
import { db } from '../../db/index'
import {
  createConversation,
  getConversationsByUserId,
  deleteConversation,
} from '../../db/queries/conversations'
import { getMessagesByConversationId } from '../../db/queries/messages'

export const getConversationsFn = createServerFn().handler(async () => {
  const userId = await requireAuth()
  return getConversationsByUserId(db, userId)
})

export const createConversationFn = createServerFn()
  .inputValidator(z.object({ title: z.string().optional() }))
  .handler(async ({ data }) => {
    const userId = await requireAuth()
    return createConversation(db, { userId, title: data.title })
  })

export const deleteConversationFn = createServerFn()
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await deleteConversation(db, data.id)
    return { success: true }
  })

export const getMessagesFn = createServerFn()
  .inputValidator(z.object({ conversationId: z.string() }))
  .handler(async ({ data }) => {
    await requireAuth()
    return getMessagesByConversationId(db, data.conversationId)
  })
