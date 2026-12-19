<<<<<<< HEAD
const express = require('express');
const cors = require('cors');
const { getAllItems, getFoundItems, addItem, claimItem, getStats } = require('./DataBase');
const { smartSearch } = require('./search'); 

const app = express();
app.use(cors());
app.use(express.json());


// Главная страница
app.get('/', (req, res) => {
  res.send(`
    <h1>🎒 WhereIsMyStuff? — API работает ✅</h1>
    <p>Это бэкенд школьных находок. Проверь эндпоинты:</p>
    <ul>
      <li><a href="/api/items">GET /api/items — все вещи которые были найдены людьми</a></li>
      <li><a href="/api/stats">GET /api/stats — статистика</a></li>
      <li><a href="/api/search?q=">GET /api/search?q= — умный поиск</a></li>
    </ul>
  `);
});




// Все вещи
app.get('/api/items', (req, res) => res.json(getAllItems()));

// Умный поиск: SQL отдаёт данные, JS считает очки совпадения
const handleSearch = (query, res) => res.json(smartSearch(query, getFoundItems()));
app.get('/api/search',  (req, res) => handleSearch(req.query.q || '', res));
app.post('/api/search', (req, res) => handleSearch(req.body.query || '', res));

// Добавление находки
app.post('/api/items', (req, res) => {
  const { category, description, color, brand, location } = req.body;
  if (!category || !description) {
    return res.status(400).json({ error: 'Нужны category и description' });
  }
  res.status(201).json(addItem({ category, description, color, brand, location }));
});

// вещь владельца
app.post('/api/items/:id/claim', (req, res) => {
  const item = claimItem(Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'Вещь не найдена' });
  res.json(item);
});


app.get('/api/stats', (req, res) => res.json(getStats()));

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🎒 WhereIsMyStuff? API + SQLite: http://localhost:${PORT}`);
});

=======
console.error('Этот отдельный Express-сервер устарел и больше не используется.')
console.error('Backend встроен в Next.js: см. app/api и lib/server.')
console.error('Запускайте приложение из корня проекта: npm run dev')
process.exitCode = 1
>>>>>>> 00c98e5 (Initial commit - WhereIsMyStuff)
