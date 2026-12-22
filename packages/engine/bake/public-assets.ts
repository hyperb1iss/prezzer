import { readdir, realpath, stat } from 'node:fs/promises'
import { basename, relative, resolve } from 'node:path'

const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT'

/** Every file under `directory`, following symlinks but never in a circle. */
async function collectFiles(directory: string, ancestors: string[] = []): Promise<string[]> {
  try {
    const real = await realpath(directory)
    if (ancestors.includes(real)) return []
    const names = await readdir(directory)
    const files = await Promise.all(
      names.map(async (name) => {
        const path = resolve(directory, name)
        const stats = await stat(path).catch((error: unknown) => {
          // A dangling link has nothing to inline.
          if (missing(error)) return null
          throw error
        })
        if (stats?.isDirectory()) return collectFiles(path, [...ancestors, real])
        return stats ? [path] : []
      })
    )
    return files.flat()
  } catch (error) {
    if (missing(error)) return []
    throw error
  }
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Every spelling a deck may use for one file. macOS hands back whatever
 * Unicode form a name was saved in, while an editor types the composed one.
 */
function spellings(path: string): string[] {
  return [path, path.normalize('NFC'), path.normalize('NFD')].flatMap((form) => [
    form,
    encodeURI(form),
    form.split('/').map(encodeURIComponent).join('/'),
  ])
}

/** Whether a rooted path found at `offset` starts there, rather than ending a longer one. */
function startsPath(text: string, offset: number): boolean {
  const before = text.slice(Math.max(0, offset - 16), offset)
  // In a script, `\n/art/x.png` is a line break and then a path, although
  // the character touching the slash is a letter.
  if (/(?<!\\)(?:\\\\)*\\(?:[bfnrtv0]|x[\da-f]{2}|u[\da-f]{4})$/i.test(before)) return true
  // A host, a parent folder, or an interpolated prefix makes it another path.
  return !/[\w%~@/}.-]$/.test(before)
}

export interface InlinedAssets {
  html: string
  /** Rooted paths of public files nothing in the output names */
  unreferenced: string[]
  /** Contents of inlined text files, which the page may show at runtime */
  texts: string[]
}

/** Replaces every literal reference to a file in `publicRoot` with its data URI. */
export async function inlinePublicAssets(
  html: string,
  publicRoot: string,
  resolvedByBundler: ReadonlySet<string>
): Promise<InlinedAssets> {
  const files = await collectFiles(publicRoot)
  const owners = new Map<string, string>()
  for (const path of files) {
    const rooted = `/${relative(publicRoot, path).replaceAll('\\', '/')}`
    for (const token of spellings(rooted)) if (html.includes(token)) owners.set(token, path)
  }

  const used = new Map<string, string>()
  const texts: string[] = []
  if (owners.size > 0) {
    // One pass, longest token first: /a.png must never rewrite the middle of
    // /a.png.license, and inserted base64 must never be rescanned. A query
    // becomes a fragment, which a data URI ignores even when a script builds
    // the rest of it; a query with its own fragment behind it is dropped.
    const alternation = [...owners.keys()]
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join('|')
    const reference = new RegExp(
      `\\.{0,2}(${alternation})(?![\\w%/-]|\\.\\w)(\\?[^"'\`\\s<>()\\\\#]*(?=#)|\\?)?`,
      'g'
    )
    const rewrite = (replace: (path: string) => string | undefined) =>
      html.replace(reference, (match, token: string, query: string | undefined, offset: number) => {
        const path = owners.get(token)
        const uri = path && startsPath(html, offset) ? replace(path) : undefined
        return uri === undefined ? match : `${uri}${query === '?' ? '#' : ''}`
      })

    const wanted = new Set<string>()
    rewrite((path) => {
      wanted.add(path)
      return undefined
    })
    await Promise.all(
      [...wanted].map(async (path) => {
        const file = Bun.file(path)
        const type = file.type || 'application/octet-stream'
        used.set(path, `data:${type};base64,${(await file.bytes()).toBase64()}`)
        if (/^text\/|json|javascript|xml/.test(type)) texts.push(await file.text())
      })
    )
    html = rewrite((path) => used.get(path))
  }

  const unreferenced = files
    .filter((path) => !used.has(path) && !basename(path).startsWith('.'))
    .filter((path) => !resolvedByBundler.has(path.normalize('NFC')))
    .map((path) => `/${relative(publicRoot, path).replaceAll('\\', '/')}`)
  return { html, unreferenced, texts }
}
