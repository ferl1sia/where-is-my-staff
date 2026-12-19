function smartSearch(query, items) {
  const q = query.toLowerCase().trim();
  if (!q) return [];

  const results = [];

  for (const item of items) {
    let score = 0;

    // Категория совпала? +30 очков
    if (item.category && q.includes(item.category.toLowerCase())) {
      score += 30;
    }

    // Цвет совпал? +25 очков
    if (item.color && q.includes(item.color.toLowerCase())) {
      score += 25;
    }

    // Бренд совпал? +20 очков
    if (item.brand && q.includes(item.brand.toLowerCase())) {
      score += 20;
    }

    // Ключевые слова из описания? +5 за каждое
    const qWords = q.split(/\s+/).filter((w) => w.length > 2);
    const descWords = item.description.toLowerCase().split(/\s+/);
    for (const w of qWords) {
      if (descWords.includes(w)) {
        score += 5;
      }
    }

    // Показываем только релевантное (порог 20 очков)
    if (score >= 20) {
      results.push({ ...item, score });
    }
  }

  // Сортируем по убыванию очков, берём топ-5
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, 5);
}

module.exports = { smartSearch };