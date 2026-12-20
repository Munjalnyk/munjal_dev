/*
 * Dashboard login: one password, stored only as a scrypt hash, and a
 * random session token in an HttpOnly cookie. Sessions live in the
 * database so "log out" really ends them.
 */
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }

export function hashPassword(password) {
  const salt = randomBytes(16)
  const hash = scryptSync(String(password), salt, 32, SCRYPT)
  // ':' separators: '$' would be expanded by some env-file parsers
  return `scrypt:${SCRYPT.N}:${SCRYPT.r}:${SCRYPT.p}:${salt.toString('base64url')}:${hash.toString('base64url')}`
}

export function verifyPassword(password, stored) {
  const parts = String(stored ?? '').trim().split(/[:$]/)
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false
  const [, N, r, p, salt, hash] = parts
  const expected = Buffer.from(hash, 'base64url')
  let actual
  try {
    actual = scryptSync(String(password), Buffer.from(salt, 'base64url'), expected.length, {
      N: Number(N),
      r: Number(r),
      p: Number(p),
      maxmem: SCRYPT.maxmem,
    })
  } catch {
    return false
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

export const newToken = () => randomBytes(32).toString('base64url')

/** Only a hash of the token is stored, so a copy of the database can't be used to log in. */
export const tokenId = (token) => createHash('sha256').update(String(token)).digest('base64url')

export function parseCookies(header = '') {
  const out = {}
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i > 0) {
      const k = part.slice(0, i).trim()
      try {
        out[k] = decodeURIComponent(part.slice(i + 1).trim())
      } catch {
        out[k] = part.slice(i + 1).trim()
      }
    }
  }
  return out
}

/** Fixed-window limiter keyed by IP (or anything). */
export function limiter({ limit, windowMs }) {
  const hits = new Map()
  return {
    take(key) {
      const now = Date.now()
      let h = hits.get(key)
      if (!h || now - h.start >= windowMs) {
        h = { start: now, n: 0 }
        hits.set(key, h)
      }
      h.n += 1
      if (hits.size > 10000) {
        for (const [k, v] of hits) if (now - v.start >= windowMs) hits.delete(k)
      }
      return h.n <= limit
    },
    reset(key) {
      hits.delete(key)
    },
  }
}
