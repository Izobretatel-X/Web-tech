// Подключаем Express и встроенный модуль path для работы с путями к файлам.
const express = require("express");
const path = require("path");

// Подключаем модуль с CRUD-функциями для работы с базой данных SQLite (лабораторная работа №7).
const tasksDb = require("./tasks");

// Создаём приложение Express.
const app = express();

// Порт берём из переменной окружения PORT, если её нет — используем 3000.
const PORT = process.env.PORT || 3000;

// Папка со статическими файлами (HTML, CSS, JS, манифест, service worker, иконки).
const PUBLIC_DIR = path.join(__dirname, "public");

// Тексты приветствий для поддерживаемых языков (по умолчанию — английский).
const GREETINGS = {
    en: (name) => `Hello, ${name}!`,
    ru: (name) => `Привет, ${name}!`
};

// Функция isValidName() проверяет имя: оно не пустое, не длиннее 50 символов
// и состоит только из букв (любых алфавитов), цифр и дефиса — без спецсимволов.
function isValidName(name) {
    return typeof name === "string" &&
        name.trim().length > 0 &&
        name.length <= 50 &&
        /^[\p{L}\p{N}-]+$/u.test(name);
}

// Функция resolveLang() выбирает язык: "ru" включает русский,
// любое другое значение (или его отсутствие) — английский по умолчанию.
function resolveLang(value) {
    return value === "ru" ? "ru" : "en";
}

// Функция parseId() превращает параметр :id из адреса в число.
// Если это не положительное целое число (например, "abc" или "-5"), возвращает null.
function parseId(value) {
    return /^\d+$/.test(value) && Number(value) > 0 ? Number(value) : null;
}

// Функция validateTaskData() проверяет тело запроса для задачи и возвращает текст ошибки
// или null, если всё верно. title — непустая строка, description — строка или null,
// completed — логическое значение (true/false или 0/1).
// Параметр required = true (для POST) означает, что title обязателен;
// при required = false (для PUT) проверяются только переданные поля.
function validateTaskData(body, required) {
    if (body.title !== undefined || required) {
        if (typeof body.title !== "string" || body.title.trim() === "") {
            return "Title is required";
        }
    }

    if (body.description !== undefined && body.description !== null && typeof body.description !== "string") {
        return "Description must be a string";
    }

    if (body.completed !== undefined && ![true, false, 0, 1].includes(body.completed)) {
        return "Completed must be a boolean";
    }

    return null;
}

// Функция pickTaskData() оставляет из тела запроса только разрешённые поля:
// title, description и completed. Остальные (id, created_at и любые чужие) отбрасываются.
function pickTaskData(body) {
    const data = {};

    if (body.title !== undefined) {
        data.title = body.title.trim();
    }

    if (body.description !== undefined) {
        data.description = body.description;
    }

    if (body.completed !== undefined) {
        data.completed = Boolean(body.completed);
    }

    return data;
}

// Middleware логирования: выводит в консоль каждый запрос (время, метод, адрес)
// и после отправки ответа — код ответа.
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);

    res.on("finish", () => {
        console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode}`);
    });

    next(); // Передаём управление дальше, иначе запрос «зависнет».
});

// Middleware раздачи статики из папки public (CSS, JS, картинки, манифест, service worker).
// index: false — главную страницу отдаёт явный маршрут GET / ниже.
app.use(express.static(PUBLIC_DIR, { index: false }));

// Middleware разбора JSON в теле запроса: после него данные POST/PUT доступны в req.body.
// Если JSON некорректный, Express вызовет обработчик ошибок ниже, и клиент получит 400.
app.use(express.json());

// Маршрут GET / — главная страница (страница из лабораторной работы №5).
app.get("/", (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

// Маршрут GET /about — страница «О себе».
app.get("/about", (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, "about.html"));
});

// Маршрут GET /api/greet без имени (Express считает его тем же, что и /api/greet/):
// имя пустое, поэтому отвечаем ошибкой 400.
app.get("/api/greet", (req, res) => {
    res.status(400).json({ error: "Invalid name" });
});

// Маршрут GET /api/greet/:name — JSON-приветствие.
// :name — параметр пути, ?lang=ru — query-параметр выбора языка.
app.get("/api/greet/:name", (req, res) => {
    const name = req.params.name;           // Параметр пути, например /api/greet/Nikolay.
    const lang = resolveLang(req.query.lang); // Параметр запроса ?lang=...

    // Неверное имя — код 400 и JSON с ошибкой.
    if (!isValidName(name)) {
        return res.status(400).json({ error: "Invalid name" });
    }

    // Успешный ответ: сообщение, время в формате ISO и использованный язык.
    res.json({
        message: GREETINGS[lang](name.trim()),
        timestamp: new Date().toISOString(),
        lang: lang
    });
});

// ===== Лабораторная работа №7. REST API задач (CRUD) на базе SQLite =====

// Маршрут GET /api/tasks (READ) — массив всех задач, новые сверху.
app.get("/api/tasks", (req, res) => {
    res.json(tasksDb.getAllTasks());
});

// Маршрут POST /api/tasks (CREATE) — создаёт задачу из JSON { title, description?, completed? }.
// Пустой title — код 400. При успехе — код 201 и созданная задача.
app.post("/api/tasks", (req, res) => {
    const body = req.body || {};
    const error = validateTaskData(body, true);

    if (error) {
        return res.status(400).json({ error });
    }

    res.status(201).json(tasksDb.createTask(pickTaskData(body)));
});

// Маршрут PUT /api/tasks/:id (UPDATE) — меняет title, description и/или completed.
// Неверный или несуществующий ID — код 404, неверные данные — код 400.
app.put("/api/tasks/:id", (req, res) => {
    const id = parseId(req.params.id);

    // Сначала проверяем, что задача существует (иначе 404), потом — данные (иначе 400).
    if (id === null || !tasksDb.getTaskById(id)) {
        return res.status(404).json({ error: "Task not found" });
    }

    const body = req.body || {};
    const error = validateTaskData(body, false);

    if (error) {
        return res.status(400).json({ error });
    }

    const data = pickTaskData(body); // Только разрешённые поля.

    // Если ни одного разрешённого поля не передано, менять нечего.
    if (Object.keys(data).length === 0) {
        return res.status(400).json({ error: "Nothing to update" });
    }

    res.json(tasksDb.updateTask(id, data));
});

// Маршрут DELETE /api/tasks/:id (DELETE) — удаляет задачу.
// Неверный или несуществующий ID — код 404.
app.delete("/api/tasks/:id", (req, res) => {
    const id = parseId(req.params.id);

    if (id === null || !tasksDb.deleteTask(id)) {
        return res.status(404).json({ error: "Task not found" });
    }

    res.json({ message: "Task deleted", id });
});

// Middleware 404: срабатывает, если ни один маршрут выше не подошёл.
app.use((req, res) => {
    res.status(404).json({ error: "Not found" });
});

// Обработчик ошибок (4 аргумента): например, некорректная запись %E0%A4%A в адресе.
// Ошибки клиента возвращаем как 400, остальные — как 500, всегда в формате JSON.
app.use((err, req, res, next) => {
    console.error("Ошибка:", err.message);

    if (err.status === 400) {
        return res.status(400).json({ error: "Bad request" });
    }

    res.status(500).json({ error: "Internal server error" });
});

// Запуск сервера и сообщение в консоль о том, на каком порту он работает.
app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
});
