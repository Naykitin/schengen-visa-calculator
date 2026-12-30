/** Spelling-insensitive form of a city name: "Łódź" = "Lodz", "Сан-Франциско" = "сан франциско" */
export const cityKey = (name) =>
  name
    .toLowerCase()
    .replace(/ł/g, 'l')
    .replace(/ß/g, 'ss')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/đ/g, 'd')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '')
