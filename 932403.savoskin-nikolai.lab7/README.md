# Лабораторная работа №7. Работа с базой данных (SQLite) и CRUD-операции

## Цель

Изучить основы работы с реляционными БД, выполнить CRUD-операции и интегрировать их с Express.

## Описание

Проект из лабораторной работы №6 (сервер на Express, PWA, API приветствия) дополнен базой данных SQLite и REST API для управления задачами. Страницы сайта, PWA, маршруты `/`, `/about`, `/api/greet/:name`, логирование и обработка ошибок не менялись.

Что добавлено:

* файл `db.js` — подключение к базе данных SQLite (`tasks.db`) и создание таблицы `tasks`, если её ещё нет;
* файл `tasks.js` — модуль с CRUD-функциями: `getAllTasks`, `getTaskById`, `createTask`, `updateTask`, `deleteTask`;
* в `server.js` — подключение модуля, разбор JSON (`express.json()`), проверка данных и четыре маршрута `/api/tasks`;
* в `package.json` — зависимость `better-sqlite3`.

## Вариант работы

**Вариант 1.** Тема «Задачи» (управление задачами с сортировкой).

## Таблица `tasks`

* `id` INTEGER PRIMARY KEY Идентификатор (присваивается автоматически)
`title` TEXT NOT NULL Название задачи
* `description` TEXT Описание (необязательное)
* `completed` BOOLEAN DEFAULT 0 Выполнена ли задача (в API отдаётся как `true`/`false`)
* `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP Дата создания (ставится автоматически)

## Маршруты API

* GET `/api/tasks` Все задачи, сортировка по `created_at` по убыванию `200` + массив задач
* POST `/api/tasks` Создать задачу `201` + созданная задача
* PUT `/api/tasks/:id` Изменить `title`, `description`, `completed` `200` + обновлённая задача
* DELETE `/api/tasks/:id` Удалить задачу `200` + `{ "message": "Task deleted", "id": 1 }`

Ошибки:

* неверный или несуществующий ID (`/api/tasks/abc`, `/api/tasks/999`) — `404` и `{ "error": "Task not found" }`;
* пустой, отсутствующий или нестроковый `title` (POST, а также PUT, если `title` передан) — `400` и `{ "error": "Title is required" }`;
* неверный тип `description` или `completed` — `400`;
* PUT без допустимых полей — `400` и `{ "error": "Nothing to update" }`;
* некорректный JSON в теле запроса — `400` и `{ "error": "Bad request" }`.

В PUT можно менять только `title`, `description` и `completed`; поля `id` и `created_at` игнорируются и не изменяются. Поля, которые не переданы, остаются прежними.

## Примеры запросов

```bash
# Создать задачу
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/tasks -ContentType "application/json" -Body '{"title":"Buy milk","description":"2 liters"}'

# Получить все задачи
Invoke-RestMethod http://localhost:3000/api/tasks | ConvertTo-Json

# Отметить задачу выполненной
Invoke-RestMethod -Method Put -Uri http://localhost:3000/api/tasks/1 -ContentType "application/json" -Body '{"completed":true}'

# Удалить задачу
Invoke-RestMethod -Method Delete -Uri http://localhost:3000/api/tasks/1
```

В PowerShell используется `Invoke-RestMethod` вместо `curl`

```пример с curl
curl -X POST http://localhost:3000/api/tasks -H "Content-Type: application/json" -d '{"title":"Купить молоко","description":"2 литра"}'
```

## Использованные технологии

* Node.js и npm
* Express (`express.static()`, `express.json()`, маршруты, параметры пути `req.params`, middleware)
* SQLite и библиотека `better-sqlite3` (подготовленные запросы)
* JSON API, коды ответов 200, 201, 400, 404 и 500
* Web App Manifest, Service Worker и Cache API (из лабораторной работы №6)

## Запуск проекта

1. Установить [Node.js](https://nodejs.org/).
2. В папке проекта установить зависимости:

```bash
npm install
```

3. Запустить сервер:

```bash
npm start
```

4. Открыть в браузере `http://localhost:3000`. Файл базы данных `tasks.db` создаётся автоматически при первом запуске. Порт можно сменить переменной `PORT`, путь к базе — переменной `DB_PATH`.

## Структура проекта

```text
.
├── public
│   ├── icons
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── icon-maskable-512.png
│   ├── images
│   │   ├── backrooms.jpg
│   │   ├── kitchen-1.jpg
│   │   ├── kitchen-2.jpg
│   │   ├── radio-1.jpg
│   │   └── Student_photo.jpg
│   ├── about.html
│   ├── index.html
│   ├── manifest.json
│   ├── pwa.js
│   ├── script.js
│   ├── service-worker.js
│   └── style.css
├── .gitignore
├── db.js
├── package.json
├── server.js
├── tasks.js
└── README.md
```
