const DATABASE = require('better-sqlite3');
const path = require('path');

const dataBaseScheme = new DATABASE(path.join(__dirname, 'school.db'));

//  Схема 
dataBaseScheme.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    category    TEXT NOT NULL,
    color       TEXT DEFAULT '',
    brand       TEXT DEFAULT '',
    description TEXT NOT NULL,
    location    TEXT DEFAULT '',
    date_found  TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'found'
                CHECK (status IN ('found', 'returned'))
  );
`);

// разметка данных
const FIELDS = `id, category, color, brand, description, location,
                date_found AS dateFound, status`;

// Демо-данные 
const data = [
  { category: 'рюкзак',      color: 'чёрный',  brand: 'Nike',         description: 'Чёрный рюкзак Nike, внутри синяя папка', location: 'возле спортзала',     dateFound: '2026-12-12 12:40' },
  { category: 'худи',        color: 'серый',   brand: 'Adidas',       description: 'Серое худи Adidas, размер M',            location: 'столовая',            dateFound: '2026-12-11 13:15' },
  { category: 'ключи',       color: '',        brand: '',             description: 'Связка ключей с брелоком в виде собаки', location: 'коридор 2 этаж',      dateFound: '2026-12-11 10:05' },
  { category: 'пенал',       color: 'синий',   brand: 'Erich Krause', description: 'Синий пенал, внутри ручки и ластик',     location: 'кабинет физики',      dateFound: '2026-12-10 11:30' },
  { category: 'форма',       color: 'белый',   brand: '',             description: 'Белая футболка для физкультуры',         location: 'раздевалка',          dateFound: '2026-12-10 14:00' },
  { category: 'наушники',    color: 'чёрный',  brand: 'JBL',          description: 'Чёрные беспроводные наушники JBL',       location: 'библиотека',          dateFound: '2026-12-09 12:00' },
  { category: 'бутылка',     color: 'красный', brand: '',             description: 'Красная бутылка',                        location: 'спортзал',            dateFound: '2026-12-09 15:20' },
  { category: 'зонт',        color: 'синий',   brand: '',             description: 'Синий зонт с рисунком звёзд',            location: 'гардероб',            dateFound: '2026-12-08 09:10' },
  { category: 'калькулятор', color: 'серый',   brand: 'Citizen',      description: 'Калькулятор Citizen в чехле',            location: 'кабинет математики',  dateFound: '2026-12-08 11:45' },
  { category: 'перчатки',    color: 'чёрный',  brand: '',             description: 'Чёрная перчатка',                        location: 'подоконник 1 этаж',   dateFound: '2026-12-07 13:30' },
  { category: 'шарф',        color: 'розовый', brand: '',             description: 'Розовый вязаный шарф',                   location: 'актовый зал',         dateFound: '2026-12-07 16:00' },
  { category: 'ланч-бокс',   color: 'зелёный', brand: '',             description: 'Зелёный ланч-бокс с рисунком Minecraft', location: 'столовая',            dateFound: '2026-12-05 12:30' },
  { category: 'очки',        color: 'чёрный',  brand: '',             description: 'Очки в чёрном футляре',                  location: 'кабинет информатики', dateFound: '2026-12-04 10:50' },
  { category: 'кроссовки',   color: 'белый',   brand: '',             description: 'Белые кроссовки, размер 38',             location: 'спортзал',            dateFound: '2026-12-03 15:40' },
  { category: 'толстовка',   color: 'чёрный',  brand: 'Nike',         description: 'Чёрная толстовка Nike с капюшоном',      location: 'стадион',             dateFound: '2026-12-02 14:10' },
];

// Заполнение базы
if (dataBaseScheme.prepare('SELECT COUNT(*) AS cnt FROM items').get().cnt === 0) {
  const insert = dataBaseScheme.prepare(`
    INSERT INTO items (category, color, brand, description, location, date_found)
    VALUES (@category, @color, @brand, @description, @location, @dateFound)
  `);
  const insertMany = dataBaseScheme.transaction((rows) => rows.forEach((r) => insert.run(r)));
  insertMany(data);
  console.log('📦 База заполнена демо-данными');
}

// Функции 
function getAllItems() {
  return dataBaseScheme.prepare(`SELECT ${FIELDS} FROM items ORDER BY id ASC`).all();
}

function getFoundItems() {
  return dataBaseScheme.prepare(`SELECT ${FIELDS} FROM items WHERE status = 'found'`).all();
}

function addItem({ category, color = '', brand = '', description, location = '' }) {
  const dateFound = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const info = dataBaseScheme.prepare(`
    INSERT INTO items (category, color, brand, description, location, date_found)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(category, color, brand, description, location, dateFound);
  return dataBaseScheme.prepare(`SELECT ${FIELDS} FROM items WHERE id = ?`).get(info.lastInsertRowid);
}



function claimItem(id) {
  const info = dataBaseScheme.prepare(`UPDATE items SET status = 'returned' WHERE id = ?`).run(id);
  if (info.changes === 0) return null;
  return dataBaseScheme.prepare(`SELECT ${FIELDS} FROM items WHERE id = ?`).get(id);
}



function getStats() {
  return dataBaseScheme.prepare(`
    SELECT COUNT(*) AS total,
           SUM(status = 'found') AS waiting,
           SUM(status = 'returned') AS returned
    FROM items
  `).get();
}




module.exports = { getAllItems, getFoundItems, addItem, claimItem, getStats };