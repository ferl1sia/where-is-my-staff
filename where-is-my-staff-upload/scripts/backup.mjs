import fs from 'node:fs/promises'
import path from 'node:path'
import Database from 'better-sqlite3'

const root = process.cwd()
const rawUrl = process.env.DATABASE_URL || 'file:./data/dev.db'
const rawPath = rawUrl.startsWith('file:') ? rawUrl.slice(5) : rawUrl
const dbPath = path.isAbsolute(rawPath) ? rawPath : path.resolve(root, rawPath)
const stamp = new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-')
const backupRoot = path.join(root, 'backups', stamp)

await fs.mkdir(backupRoot, { recursive: true })
try {
  const source = new Database(dbPath, { readonly: true, fileMustExist: true })
  await source.backup(path.join(backupRoot, 'dev.db'))
  source.close()
  const uploadsPath = path.join(root, 'data', 'uploads')
  try { await fs.cp(uploadsPath, path.join(backupRoot, 'uploads'), { recursive: true }) } catch (error) { if (error?.code !== 'ENOENT') throw error }
  console.log(`Резервная копия базы данных и фотографий сохранена: ${backupRoot}`)
} catch (error) {
  console.error(`Не удалось скопировать SQLite (${dbPath}):`, error instanceof Error ? error.message : error)
  process.exitCode = 1
}
