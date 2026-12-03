// Модуль подключения к базе данных SQLite.
// Подключаем библиотеку better-sqlite3 (синхронный драйвер SQLite) и модуль path для путей.
const Database = require("better-sqlite3");
const path = require("path");

// Путь к файлу базы данных: берём из переменной окружения DB_PATH,
// если её нет — создаём файл tasks.db рядом с server.js.
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "tasks.db");

// Открываем базу данных. Если файла нет, SQLite создаст его автоматически.
const db = new Database(DB_PATH);

// Создаём таблицу tasks, если она ещё не существует (IF NOT EXISTS),
// поэтому при каждом запуске сервера данные сохраняются.
// id — первичный ключ (SQLite сам увеличивает его при вставке),
// title — обязательное поле, completed — по умолчанию 0 (не выполнена),
// created_at — дата создания, ставится автоматически текущим временем.
db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        completed BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// Экспортируем объект базы данных, чтобы им пользовался модуль tasks.js.
module.exports = db;
