import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from '../../src/lib/password'

describe('password hashing', () => {
  it('hashes a password', async () => {
    const hashed = await hashPassword('mysecurepassword')
    expect(hashed).toBeDefined()
    expect(hashed).not.toBe('mysecurepassword')
    expect(hashed).toMatch(/^\$argon2/)
  })

  it('produces different hashes for same input (salted)', async () => {
    const hash1 = await hashPassword('same-password')
    const hash2 = await hashPassword('same-password')
    expect(hash1).not.toBe(hash2)
  })

  it('verifies correct password', async () => {
    const hashed = await hashPassword('correctpassword')
    const result = await verifyPassword('correctpassword', hashed)
    expect(result).toBe(true)
  })

  it('rejects incorrect password', async () => {
    const hashed = await hashPassword('correctpassword')
    const result = await verifyPassword('wrongpassword', hashed)
    expect(result).toBe(false)
  })
})
