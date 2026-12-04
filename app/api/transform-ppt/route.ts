import { NextRequest, NextResponse } from 'next/server'
import PizZip from 'pizzip'
import { pptxFilesToMarkdown } from '@/lib/ppt'

// memory storage (it doesn't persist)
const markdownStore = new Map()

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('ppt')

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    const zip = new PizZip(buffer)

    const markdown = pptxFilesToMarkdown(zip.files)

    // generate random id for markdown
    const id = crypto.randomUUID()

    // store markdown in memory
    markdownStore.set(id, markdown)

    // redirect to preview page with id
    const previewUrl = `/preview?type=ppt&id=${id}`
    // The upload form asks for JSON so the browser keeps its own copy (see lib/preview-store.ts)
    if (req.headers.get('accept')?.includes('application/json')) {
      return NextResponse.json({ id, markdown, previewUrl })
    }
    return NextResponse.redirect(new URL(previewUrl, req.url))
  } catch (error) {
    return NextResponse.json(
      { error: `Internal server error: ${error}` },
      { status: 500 }
    )
  }
}

// endpoint to get markdown information from preview page
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')

  if (!id || !markdownStore.has(id)) {
    return NextResponse.json({ error: 'Markdown not found' }, { status: 404 })
  }

  return NextResponse.json({ markdown: markdownStore.get(id) })
}
