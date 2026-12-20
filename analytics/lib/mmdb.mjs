/*
 * Minimal reader for MaxMind DB (.mmdb) files, such as the free DB-IP Lite
 * databases. It reads the file on demand through a small page cache instead
 * of loading it into memory, so a 125 MB city database costs a few MB of RAM.
 *
 * Format: https://maxmind.github.io/MaxMind-DB/
 */
import { closeSync, fstatSync, openSync, readSync } from 'node:fs'
import { isIPv4, isIPv6 } from 'node:net'

const METADATA_MARKER = Buffer.concat([Buffer.from([0xab, 0xcd, 0xef]), Buffer.from('MaxMind.com')])
const PAGE = 4096

export class MMDB {
  constructor(file, { cachePages = 1024 } = {}) {
    this.fd = openSync(file, 'r')
    this.size = fstatSync(this.fd).size
    this.pages = new Map()
    this.cachePages = cachePages

    const tailLen = Math.min(this.size, 128 * 1024)
    const tail = Buffer.alloc(tailLen)
    readSync(this.fd, tail, 0, tailLen, this.size - tailLen)
    const at = tail.lastIndexOf(METADATA_MARKER)
    if (at < 0) throw new Error(`${file}: not a MaxMind DB file`)
    const metaStart = this.size - tailLen + at + METADATA_MARKER.length
    this.meta = this.decode(metaStart, metaStart)[0]

    const { node_count, record_size, ip_version } = this.meta
    if (![24, 28, 32].includes(record_size)) throw new Error(`${file}: unsupported record size ${record_size}`)
    this.nodeCount = node_count
    this.recordSize = record_size
    this.ipVersion = ip_version
    this.nodeBytes = record_size / 4
    this.dataStart = node_count * this.nodeBytes + 16

    // IPv4 addresses live under ::/96 in an IPv6 tree
    let node = 0
    if (ip_version === 6) {
      for (let i = 0; i < 96 && node < node_count; i++) node = this.record(node, 0)
    }
    this.ipv4Start = node
  }

  close() {
    closeSync(this.fd)
  }

  /** Look up an IP address; returns the decoded record or null. */
  get(ip) {
    const bytes = ipBytes(ip)
    if (!bytes) return null
    let node
    if (bytes.length === 4) node = this.ipv4Start
    else if (this.ipVersion === 4) return null
    else node = 0

    const bits = bytes.length * 8
    for (let i = 0; i < bits && node < this.nodeCount; i++) {
      node = this.record(node, (bytes[i >> 3] >> (7 - (i & 7))) & 1)
    }
    if (node <= this.nodeCount) return null
    return this.decode(this.dataStart + node - this.nodeCount - 16, this.dataStart)[0]
  }

  record(node, bit) {
    const b = this.read(node * this.nodeBytes, this.nodeBytes)
    switch (this.recordSize) {
      case 24:
        return bit ? b.readUIntBE(3, 3) : b.readUIntBE(0, 3)
      case 28:
        return bit ? ((b[3] & 0x0f) << 24) + b.readUIntBE(4, 3) : ((b[3] & 0xf0) << 20) + b.readUIntBE(0, 3)
      default:
        return bit ? b.readUInt32BE(4) : b.readUInt32BE(0)
    }
  }

  read(offset, length) {
    const first = Math.floor(offset / PAGE)
    const last = Math.floor((offset + length - 1) / PAGE)
    if (first === last) {
      const start = offset - first * PAGE
      return this.page(first).subarray(start, start + length)
    }
    const out = Buffer.alloc(length)
    let written = 0
    for (let p = first; p <= last; p++) {
      const page = this.page(p)
      const start = p === first ? offset - p * PAGE : 0
      const n = Math.min(page.length - start, length - written)
      page.copy(out, written, start, start + n)
      written += n
    }
    return out
  }

  page(index) {
    let buf = this.pages.get(index)
    if (buf) {
      this.pages.delete(index)
      this.pages.set(index, buf)
      return buf
    }
    const len = Math.min(PAGE, this.size - index * PAGE)
    buf = Buffer.alloc(Math.max(0, len))
    if (len > 0) readSync(this.fd, buf, 0, len, index * PAGE)
    this.pages.set(index, buf)
    if (this.pages.size > this.cachePages) this.pages.delete(this.pages.keys().next().value)
    return buf
  }

  /** Decode one value; returns [value, offset after it]. Pointers resolve against `base`. */
  decode(offset, base) {
    const ctrl = this.read(offset, 1)[0]
    offset += 1
    let type = ctrl >> 5

    if (type === 1) {
      const ss = (ctrl >> 3) & 3
      const vvv = ctrl & 7
      let p
      if (ss === 0) {
        p = (vvv << 8) | this.read(offset, 1)[0]
        offset += 1
      } else if (ss === 1) {
        const b = this.read(offset, 2)
        p = ((vvv << 16) | (b[0] << 8) | b[1]) + 2048
        offset += 2
      } else if (ss === 2) {
        const b = this.read(offset, 3)
        p = vvv * 0x1000000 + ((b[0] << 16) | (b[1] << 8) | b[2]) + 526336
        offset += 3
      } else {
        p = this.read(offset, 4).readUInt32BE(0)
        offset += 4
      }
      return [this.decode(base + p, base)[0], offset]
    }

    if (type === 0) {
      type = 7 + this.read(offset, 1)[0]
      offset += 1
    }

    let size = ctrl & 0x1f
    if (size === 29) {
      size = 29 + this.read(offset, 1)[0]
      offset += 1
    } else if (size === 30) {
      size = 285 + this.read(offset, 2).readUInt16BE(0)
      offset += 2
    } else if (size === 31) {
      size = 65821 + this.read(offset, 3).readUIntBE(0, 3)
      offset += 3
    }

    switch (type) {
      case 2:
        return [this.read(offset, size).toString('utf8'), offset + size]
      case 3:
        return [this.read(offset, 8).readDoubleBE(0), offset + 8]
      case 4:
        return [Buffer.from(this.read(offset, size)), offset + size]
      case 5:
      case 6:
      case 9:
      case 10:
        return [this.uint(offset, size), offset + size]
      case 7: {
        const obj = {}
        for (let i = 0; i < size; i++) {
          const [key, afterKey] = this.decode(offset, base)
          const [value, afterValue] = this.decode(afterKey, base)
          obj[key] = value
          offset = afterValue
        }
        return [obj, offset]
      }
      case 8: {
        if (size === 0) return [0, offset]
        const b = this.read(offset, size)
        return [size === 4 ? b.readInt32BE(0) : b.readUIntBE(0, size), offset + size]
      }
      case 11: {
        const arr = []
        for (let i = 0; i < size; i++) {
          const [value, next] = this.decode(offset, base)
          arr.push(value)
          offset = next
        }
        return [arr, offset]
      }
      case 14:
        return [size !== 0, offset]
      case 15:
        return [this.read(offset, 4).readFloatBE(0), offset + 4]
      default:
        throw new Error(`mmdb: unknown data type ${type} at ${offset - 1}`)
    }
  }

  uint(offset, size) {
    if (size === 0) return 0
    const b = this.read(offset, size)
    if (size <= 6) return b.readUIntBE(0, size)
    let v = 0n
    for (const x of b) v = (v << 8n) | BigInt(x)
    return v <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(v) : v.toString()
  }
}

/** IPv4 → 4 bytes, IPv6 → 16 bytes (IPv4-mapped IPv6 → 4 bytes), anything else → null. */
export function ipBytes(ip) {
  if (typeof ip !== 'string') return null
  ip = ip.trim()
  if (ip.startsWith('::ffff:') && isIPv4(ip.slice(7))) ip = ip.slice(7)
  if (isIPv4(ip)) return Uint8Array.from(ip.split('.').map(Number))
  if (!isIPv6(ip)) return null

  let s = ip.split('%')[0]
  let v4 = null
  const m = s.match(/(\d{1,3}(?:\.\d{1,3}){3})$/)
  if (m) {
    v4 = m[1].split('.').map(Number)
    s = s.slice(0, -m[1].length) + '0:0'
  }
  const [head, tail] = s.includes('::') ? s.split('::') : [s, null]
  const h = head ? head.split(':').filter(Boolean) : []
  const t = tail ? tail.split(':').filter(Boolean) : []
  const groups = [...h, ...Array(8 - h.length - t.length).fill('0'), ...t]
  if (groups.length !== 8) return null
  const out = new Uint8Array(16)
  groups.forEach((g, i) => {
    const n = parseInt(g, 16)
    out[i * 2] = n >> 8
    out[i * 2 + 1] = n & 0xff
  })
  if (v4) out.set(v4, 12)
  return out
}
