import type { Page, Text } from 'pdf2json'

/**
 * Convierte una página (objeto de pdf2json) a Markdown.
 * Se agrupan los textos por líneas basadas en la coordenada Y (agrupando con una precisión de 0.1)
 * y se aplica la heurística para detectar títulos y subtítulos.
 */
export function pageToMarkdown(page: Page): string {
  // Agrupar elementos de texto por línea (según la coordenada Y)
  const linesMap = new Map<number, { texts: string[]; fontSizes: number[] }>()

  page.Texts.forEach((item: Text) => {
    // La propiedad "y" indica la posición vertical (se agrupa con 1 decimal de precisión)
    const y = parseFloat(item.y.toString())
    const yKey = Math.round(y * 10) / 10

    // Decodificar el texto (viene URL-encoded)
    const text = decodeURIComponent(item.R[0].T)
    // Suponemos que el arreglo TS: [?, fontSize, ...]
    const fontSize = item.R[0].TS[1] || 0

    if (!linesMap.has(yKey)) {
      linesMap.set(yKey, { texts: [text], fontSizes: [fontSize] })
    } else {
      const line = linesMap.get(yKey)
      line?.texts.push(text)
      line?.fontSizes.push(fontSize)
    }
  })

  // Convertir el mapa a un arreglo ordenado por la coordenada Y
  const lines = Array.from(linesMap.entries())
    .sort((a, b) => a[0] - b[0])
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    .map(([_, line]) => {
      return {
        text: line.texts.join(' '),
        avgFont:
          line.fontSizes.reduce((sum, f) => sum + f, 0) / line.fontSizes.length,
      }
    })

  if (lines.length === 0) return ''

  // Calcular la mediana de tamaño de fuente de la página
  const fontSizes = lines.map((line) => line.avgFont).sort((a, b) => a - b)
  const medianFont = fontSizes[Math.floor(fontSizes.length / 2)] || 0

  let md = ''
  let startIndex = 0

  // Heurística para detectar el título: la primera línea con tamaño > 1.2 × mediana
  if (lines[0].avgFont > medianFont * 1.2) {
    md += `# ${lines[0].text}\n\n`
    startIndex = 1

    // Si la siguiente línea cumple un criterio (por ejemplo, > 1.1× la mediana) se marca como subtítulo
    if (
      lines.length > 1 &&
      lines[1].avgFont > medianFont * 1.1 &&
      lines[1].avgFont <= medianFont * 1.2
    ) {
      md += `### ${lines[1].text}\n\n`
      startIndex = 2
    }
  }

  // El resto se incluye como párrafos normales
  for (let i = startIndex; i < lines.length; i++) {
    md += `${lines[i].text}\n\n`
  }

  return md.trim()
}
