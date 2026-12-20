/*
 * IP → place and network, from local DB-IP Lite files (CC BY 4.0).
 * Works with both the official DB-IP/MaxMind field layout and the flat
 * layout used by the ip-location-db mirrors. Missing files just mean no
 * location data; nothing ever leaves the server.
 */
import { existsSync } from 'node:fs'
import { MMDB, ipBytes } from './mmdb.mjs'

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' })

function open(file, log) {
  if (!file || !existsSync(file)) return null
  try {
    return new MMDB(file)
  } catch (err) {
    log?.(`geo: cannot read ${file}: ${err.message}`)
    return null
  }
}

export function countryName(code) {
  if (!code) return null
  try {
    return regionNames.of(code) ?? code
  } catch {
    return code
  }
}

/** True for loopback, private, link-local and carrier-grade NAT ranges. */
export function isPrivateIP(ip) {
  const b = ipBytes(ip)
  if (!b) return true
  if (b.length === 4) {
    const [a, c] = b
    return a === 10 || a === 127 || a === 0 || (a === 172 && c >= 16 && c <= 31) || (a === 192 && c === 168) || (a === 169 && c === 254) || (a === 100 && c >= 64 && c <= 127)
  }
  const zero = b.every((x, i) => i === 15 || x === 0)
  return (zero && (b[15] === 1 || b[15] === 0)) || (b[0] & 0xfe) === 0xfc || (b[0] === 0xfe && (b[1] & 0xc0) === 0x80)
}

function fromCity(r) {
  if (!r) return {}
  const country = r.country?.iso_code ?? r.country_code ?? null
  return {
    country,
    countryName: r.country?.names?.en ?? countryName(country),
    region: r.subdivisions?.[0]?.names?.en ?? r.state1 ?? null,
    city: r.city?.names?.en ?? (typeof r.city === 'string' ? r.city : null),
    lat: r.location?.latitude ?? r.latitude ?? null,
    lon: r.location?.longitude ?? r.longitude ?? null,
    tz: r.location?.time_zone ?? r.timezone ?? null,
  }
}

function fromAsn(r) {
  if (!r) return {}
  return {
    asn: r.autonomous_system_number ?? null,
    org: r.autonomous_system_organization ?? r.as_organization ?? null,
  }
}

export function createGeo({ cityFile, asnFile, log } = {}) {
  let city = open(cityFile, log)
  let asn = open(asnFile, log)
  const cache = new Map()

  return {
    get available() {
      return { city: Boolean(city), asn: Boolean(asn) }
    },
    get meta() {
      return {
        city: city ? { type: city.meta.database_type, built: city.meta.build_epoch * 1000 } : null,
        asn: asn ? { type: asn.meta.database_type, built: asn.meta.build_epoch * 1000 } : null,
      }
    },
    /** Re-open the files (after the monthly update). */
    reload() {
      city?.close()
      asn?.close()
      city = open(cityFile, log)
      asn = open(asnFile, log)
      cache.clear()
    },
    lookup(ip) {
      if (!ip || isPrivateIP(ip)) return {}
      const hit = cache.get(ip)
      if (hit) return hit
      let out = {}
      try {
        out = { ...fromCity(city?.get(ip)), ...fromAsn(asn?.get(ip)) }
      } catch (err) {
        log?.(`geo: lookup failed for an address: ${err.message}`)
      }
      cache.set(ip, out)
      if (cache.size > 5000) cache.delete(cache.keys().next().value)
      return out
    },
  }
}
