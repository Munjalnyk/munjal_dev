#!/usr/bin/env node
/*
 * Makes the ADMIN_PASSWORD_HASH line for the analytics env file.
 *   node scripts/hash-password.mjs              asks for the password (hidden)
 *   printf '%s' "$PW" | node scripts/hash-password.mjs   reads it from stdin
 * The password itself is never stored, only a scrypt hash of it. Prompts go to stderr and
 * the result to stdout, so  line=$(node scripts/hash-password.mjs)  works.
 */
import { hashPassword } from '../lib/auth.mjs'

async function ask(prompt) {
  const { stdin, stderr } = process
  if (!stdin.isTTY) {
    let data = ''
    for await (const chunk of stdin) data += chunk
    return data.replace(/\r?\n$/, '')
  }
  stderr.write(prompt)
  stdin.setRawMode(true)
  stdin.setEncoding('utf8')
  stdin.resume()
  return new Promise((done) => {
    let value = ''
    const onData = (chunk) => {
      for (const c of chunk) {
        if (c === '\r' || c === '\n' || c === '\u0004') {
          stdin.setRawMode(false)
          stdin.pause()
          stdin.off('data', onData)
          stderr.write('\n')
          return done(value)
        }
        if (c === '\u0003') {
          stderr.write('\n')
          process.exit(130)
        }
        value = c === '\u007f' || c === '\b' ? value.slice(0, -1) : value + c
      }
    }
    stdin.on('data', onData)
  })
}

const password = await ask('New dashboard password: ')
if (password.length < 12) {
  console.error('Use at least 12 characters.')
  process.exit(1)
}
if (process.stdin.isTTY && (await ask('Type it again: ')) !== password) {
  console.error('The two entries do not match.')
  process.exit(1)
}
console.log(`ADMIN_PASSWORD_HASH=${hashPassword(password)}`)
