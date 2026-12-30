// Usage: npm i --no-save all-the-cities && node tools/globe/build-cities.mjs
// Coordinates: GeoNames (CC BY 4.0) through the all-the-cities package. Names in app languages: aliases.txt
import fs from 'fs'
import { createRequire } from 'module'
import { cityKey } from '../../src/globe/cityKey.js'

const require = createRequire(process.env.CITIES_FROM || import.meta.url)
const all = require('all-the-cities').sort((a, b) => b.population - a.population)
const NEAR = new Set('AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH IE GB CY UA MD RS ME BA MK AL XK TR GE AM'.split(' '))
const out = {}
const add = (city, name) => {
  const key = cityKey(name)
  const list = (out[city.country] ??= {})
  if (key && !list[key]) list[key] = city.loc.coordinates.map((v) => Math.round(v * 100)).reverse()
}
const aliases = fs.readFileSync(new URL('./aliases.txt', import.meta.url), 'utf8').split('\n').filter(Boolean)
for (const line of aliases) {
  const [, country, name, rest] = line.match(/^(\w\w) ([^:]+): (.+)$/)
  const names = [name, ...rest.trim().split(', ')]
  const keys = names.map(cityKey)
  const city = all.find((c) => c.country === country && keys.includes(cityKey(c.name)))
  if (!city) { console.log('not found:', country, name); continue }
  for (const alias of names) add(city, alias)
}
for (const city of all) if (city.population >= (NEAR.has(city.country) ? 20000 : 300000)) add(city, city.name)
fs.writeFileSync(new URL('../../src/globe/cities.json', import.meta.url), JSON.stringify(out))
console.log(Object.values(out).reduce((n, l) => n + Object.keys(l).length, 0), 'names')
