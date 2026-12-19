import fs from 'node:fs/promises'
import path from 'node:path'
import Database from 'better-sqlite3'

const root = process.cwd()
const rawUrl = process.env.DATABASE_URL || 'file:./data/dev.db'
const rawPath = rawUrl.startsWith('file:') ? rawUrl.slice(5) : rawUrl
const dbPath = path.isAbsolute(rawPath) ? rawPath : path.resolve(root, rawPath)
const uploadsPath = path.join(root, 'uploads')
const stamp = new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-')
const backupRoot = path.join(root, 'backups', stamp)

await fs.mkdir(backupRoot, { recursive: true })
try {
  const source = new Database(dbPath, { readonly: true, fileMustExist: true })
  await source.backup(path.join(backupRoot, 'school.db'))
  source.close()
} catch (error) {
  console.error(`Не удалось скопировать SQLite (${dbPath}):`, error.message)
  process.exitCode = 1
}
try {
  await fs.cp(uploadsPath, path.join(backupRoot, 'uploads'), { recursive: true, errorOnExist: false, force: true })
} catch (error) {
  if (error.code !== 'ENOENT') {
    console.error('Не удалось скопировать папку uploads:', error.message)
    process.exitCode = 1
  }
}
console.log(`Резервная копия: ${backupRoot}`)
