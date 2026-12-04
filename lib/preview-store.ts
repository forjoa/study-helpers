/**
 * Hands the converted Markdown from the upload form to the preview page in this browser tab.
 * The API also keeps it in server memory, but on serverless hosting the preview request can
 * reach a different instance than the upload did, so the tab's own copy comes first.
 */
const key = (id: string) => `study-helpers/markdown/${id}`

export function saveMarkdown(id: string, markdown: string, storage: Pick<Storage, 'setItem'> = sessionStorage): void {
  try {
    storage.setItem(key(id), markdown)
  } catch {
    // Storage full or disabled: the preview falls back to the server copy
  }
}

export function loadMarkdown(id: string, storage: Pick<Storage, 'getItem'> = sessionStorage): string | null {
  try {
    return storage.getItem(key(id))
  } catch {
    return null
  }
}
