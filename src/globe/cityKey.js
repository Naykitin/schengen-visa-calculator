const CYRILLIC = { і: 'и', ї: 'и', ы: 'и', є: 'е', э: 'е', ґ: 'г', ь: '', ъ: '' }
const LATIN = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p',
  р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ю: 'yu', я: 'ya',
}
const GERMAN = { ...LATIN, в: 'w', ц: 'z', ш: 'sch' }

/** Spelling-insensitive form of a city name: "Łódź" = "Lodz", "Аліканте" = "Аликанте" */
export const cityKey = (name) =>
  name
    .toLowerCase()
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/đ/g, 'd')
    .replace(/ı/g, 'i')
    .replace(/[іїыєэґьъ]/g, (c) => CYRILLIC[c])
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '')

/** Keys to try in order: as written, then Cyrillic spelled with Latin letters ("Падерборн" = "Paderborn") */
export const cityKeys = (name) => {
  const key = cityKey(name)
  if (!/[а-я]/.test(key)) return [key]
  return [key, ...[LATIN, GERMAN].map((map) => key.replace(/[а-я]/g, (c) => map[c] ?? c))]
}
