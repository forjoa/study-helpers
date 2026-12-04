// archivo: /app/api/pdf-to-md/route.ts (o la ruta que prefieras)
import { NextRequest, NextResponse } from 'next/server'
import PDFParser, { Page } from 'pdf2json'
import { pageToMarkdown } from '@/lib/pdf'

// Almacenamiento en memoria (no persiste)
const markdownStore = new Map<string, string>()

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('pdf')

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: 'No se subió ningún archivo' },
        { status: 400 }
      )
    }

    // Leer el archivo en un buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Convertir el PDF a Markdown usando nuestra función
    const markdown = await pdfBufferToMarkdown(buffer)

    // Generar un id único para almacenar el markdown
    const id = crypto.randomUUID()
    markdownStore.set(id, markdown)

    // Redireccionar a la página de preview (o a donde desees)
    const previewUrl = `/preview?type=pdf&id=${id}`
    // The upload form asks for JSON so the browser keeps its own copy (see lib/preview-store.ts)
    if (req.headers.get('accept')?.includes('application/json')) {
      return NextResponse.json({ id, markdown, previewUrl })
    }
    return NextResponse.redirect(new URL(previewUrl, req.url))
  } catch (error) {
    return NextResponse.json(
      { error: `Error interno del servidor: ${error}` },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')

  if (!id || !markdownStore.has(id)) {
    return NextResponse.json(
      { error: 'Markdown no encontrado' },
      { status: 404 }
    )
  }

  return NextResponse.json({ markdown: markdownStore.get(id) })
}

/**
 * Convierte el buffer de un PDF a Markdown.
 * Se procesa cada página usando pdf2json y se aplica una heurística:
 * - Se agrupan los textos en líneas (por coordenada Y)
 * - Se calcula el tamaño de fuente promedio de cada línea
 * - Si la primera línea tiene un tamaño significativamente mayor (por ejemplo, > 1.2× la mediana de la página),
 *   se trata como título (usando "#").
 * - Si la segunda línea cumple un criterio similar (por ejemplo, > 1.1× la mediana pero menor que el título),
 *   se marca como subtítulo (usando "###").
 * - El resto se deja como párrafos normales.
 */
async function pdfBufferToMarkdown(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser()

    pdfParser.on('pdfParser_dataError', (errData) => {
      reject(errData instanceof Error ? errData : errData.parserError)
    })

    pdfParser.on('pdfParser_dataReady', (pdfData) => {
      let markdown = ''

      // Recorrer cada página del PDF
      pdfData.Pages.forEach((page: Page) => {
        const pageMarkdown = pageToMarkdown(page)
        // Separamos las páginas con un salto de línea adicional (sin incluir número de página)
        markdown += pageMarkdown + '\n\n'
      })

      resolve(markdown.trim())
    })

    // Procesar el buffer
    pdfParser.parseBuffer(buffer)
  })
}
