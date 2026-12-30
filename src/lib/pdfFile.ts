/** Wraps ready JPEG pages (A4) into a PDF. Pictures keep every alphabet readable without embedding fonts */
export function buildPdf(pages: Array<{ jpeg: Uint8Array; width: number; height: number }>): Uint8Array {
  const encoder = new TextEncoder()
  const chunks: Uint8Array[] = []
  const offsets: number[] = []
  let size = 0
  const add = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part
    chunks.push(bytes)
    size += bytes.length
  }
  const object = (id: number, body: () => void) => {
    offsets[id] = size
    add(`${id} 0 obj\n`)
    body()
    add('\nendobj\n')
  }

  const [pageWidth, pageHeight] = [595.28, 841.89]
  add('%PDF-1.4\n')
  object(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'))
  object(2, () => add(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`))
  pages.forEach(({ jpeg, width, height }, i) => {
    const id = 3 + i * 3
    const draw = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Page Do Q`
    object(id, () =>
      add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Contents ${id + 1} 0 R /Resources << /XObject << /Page ${id + 2} 0 R >> >> >>`)
    )
    object(id + 1, () => add(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`))
    object(id + 2, () => {
      add(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`)
      add(jpeg)
      add('\nendstream')
    })
  })
  const start = size
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`)
  for (const offset of offsets.slice(1)) add(`${String(offset).padStart(10, '0')} 00000 n \n`)
  add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)

  const result = new Uint8Array(size)
  let position = 0
  for (const chunk of chunks) {
    result.set(chunk, position)
    position += chunk.length
  }
  return result
}

export interface TripTable {
  title: string
  lines: string[]
  head: string[]
  rows: string[][]
  footer: string
}

const [WIDTH, HEIGHT, MARGIN] = [1654, 2339, 120] // A4 at 200 dpi
const COLUMNS = [0, 340, 680, 850] // offsets from the left margin
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'

const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Canvas is unavailable'))), 'image/jpeg', 0.9)
  )

function wrap(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (line && context.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}

export async function tripTablePdf(table: TripTable, name: string): Promise<File> {
  const pages: Array<{ jpeg: Uint8Array; width: number; height: number }> = []
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is unavailable')
  const inner = WIDTH - MARGIN * 2
  const text = (value: string, x: number, y: number, size: number, weight = 400, color = '#10282b') => {
    context.font = `${weight} ${size}px ${FONT}`
    context.fillStyle = color
    context.fillText(value, x, y)
  }
  const rule = (y: number, color: string) => {
    context.fillStyle = color
    context.fillRect(MARGIN, y, inner, 2)
  }

  let y = 0
  const startPage = () => {
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, WIDTH, HEIGHT)
    y = MARGIN + 50
    if (pages.length === 0) {
      text(table.title, MARGIN, y, 52, 700)
      y += 24
      for (const line of table.lines) text(line, MARGIN, (y += 44), 30)
      y += 90
    }
    table.head.forEach((cell, i) => text(cell, MARGIN + COLUMNS[i], y, 28, 700, '#3d6b6e'))
    rule((y += 22), '#10282b')
  }
  const endPage = async () => {
    context.font = `400 24px ${FONT}`
    wrap(context, table.footer, inner - 80).forEach((line, i) => text(line, MARGIN, HEIGHT - MARGIN + i * 32, 24, 400, '#3d6b6e'))
    text(String(pages.length + 1), WIDTH - MARGIN - 20, HEIGHT - MARGIN, 24, 400, '#3d6b6e')
    pages.push({ jpeg: new Uint8Array(await (await toBlob(canvas)).arrayBuffer()), width: WIDTH, height: HEIGHT })
  }

  startPage()
  for (const row of table.rows) {
    context.font = `400 30px ${FONT}`
    const place = wrap(context, row[3], inner - COLUMNS[3])
    const height = place.length * 40 + 26
    if (y + height > HEIGHT - MARGIN - 80) {
      await endPage()
      startPage()
    }
    row.slice(0, 3).forEach((cell, i) => text(cell, MARGIN + COLUMNS[i], y + 44, 30))
    place.forEach((line, i) => text(line, MARGIN + COLUMNS[3], y + 44 + i * 40, 30))
    rule((y += height), '#d5e0de')
  }
  await endPage()
  return new File([buildPdf(pages) as BlobPart], name, { type: 'application/pdf' })
}
