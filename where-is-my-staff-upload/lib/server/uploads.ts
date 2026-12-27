import 'server-only'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const UPLOAD_DIR = path.join(process.cwd(), 'uploads')
const MAX_FILE_SIZE = 5 * 1024 * 1024
const MIME_EXTENSIONS: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }

function hasValidSignature(buffer: Buffer, mime: string) {
  if (mime === 'image/jpeg') return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  if (mime === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  if (mime === 'image/webp') return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
  return false
}

export function validatePhotos(files: File[]): string | null {
  if (files.length > 5) return 'Можно загрузить не более 5 фотографий.'
  for (const file of files) {
    if (!MIME_EXTENSIONS[file.type]) return 'Поддерживаются только JPG, PNG и WebP.'
    if (!file.size || file.size > MAX_FILE_SIZE) return 'Размер каждого файла не должен превышать 5 МБ.'
  }
  return null
}

export async function savePhotos(files: File[]): Promise<string[]> {
  await mkdir(UPLOAD_DIR, { recursive: true })
  const saved: string[] = []
  try {
    for (const file of files) {
      const buffer = Buffer.from(await file.arrayBuffer())
      if (!hasValidSignature(buffer, file.type)) throw new Error('Файл не похож на изображение указанного формата.')
      const filename = `${randomUUID()}${MIME_EXTENSIONS[file.type]}`
      await writeFile(path.join(UPLOAD_DIR, filename), buffer, { flag: 'wx' })
      saved.push(filename)
    }
    return saved
  } catch (error) {
    await deletePhotos(saved)
    throw error
  }
}

export async function deletePhotos(filenames: string[]) {
  await Promise.all(filenames.map(async (filename) => {
    if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(filename)) return
    try { await unlink(path.join(UPLOAD_DIR, filename)) } catch { /* the file may already be gone */ }
  }))
}

export function uploadFilePath(filename: string) {
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/i.test(filename)) return null
  return path.join(UPLOAD_DIR, filename)
}
