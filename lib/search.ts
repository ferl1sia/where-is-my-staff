import type { PublicItem } from '@/lib/catalog'
const ignored = new Set(['и', 'в', 'на', 'с', 'из', 'для', 'а', 'у', 'по', 'это', 'был', 'была', 'мой', 'моя', 'мои', 'мое', 'нашел', 'потерял'])
function tokens(value: string) { return value.toLowerCase().replaceAll('ё', 'е').match(/[а-яa-z0-9]+/g)?.filter(word => word.length > 1 && !ignored.has(word)) ?? [] }
function similar(a: string, b: string) {
  if (a === b) return true
  const colors = ['черн', 'бел', 'син', 'голуб', 'зелен', 'красн', 'сер', 'желт', 'оранж', 'фиолет', 'коричнев', 'розов']
  if (colors.some(color => a.startsWith(color) && b.startsWith(color))) return true
  if (a.length < 4 || b.length < 4) return false
  return a.slice(0, 4) === b.slice(0, 4)
}
export function scoreItem(item: PublicItem, query: string) {
  const words = [...new Set(tokens(query))]
  if (!words.length) return 0
  const fields = [[item.title, 6], [item.category, 4], [item.brand ?? '', 5], [item.color, 3], [item.description, 2], [item.location, 2]] as const
  let matched = 0, score = 0
  for (const word of words) {
    let best = 0
    for (const [field, weight] of fields) if (tokens(field).some(token => similar(word, token))) best = Math.max(best, weight)
    if (best) { matched++; score += best }
  }
  return matched >= Math.ceil(words.length * 0.6) ? score : 0
}
