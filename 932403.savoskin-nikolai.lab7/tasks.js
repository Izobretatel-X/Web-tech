// Модуль CRUD-функций для таблицы tasks.
// Здесь только работа с базой данных: проверки запросов и HTTP-ответы остаются в server.js.
const db = require("./db");

// Подготовленные SQL-запросы (prepared statements). Они создаются один раз,
// а значения подставляются через "?" — это защищает от SQL-инъекций.
const selectAll = db.prepare("SELECT * FROM tasks ORDER BY created_at DESC, id DESC");
const selectById = db.prepare("SELECT * FROM tasks WHERE id = ?");
const insertTask = db.prepare("INSERT INTO tasks (title, description, completed) VALUES (?, ?, ?)");
const updateTaskById = db.prepare("UPDATE tasks SET title = ?, description = ?, completed = ? WHERE id = ?");
const deleteTaskById = db.prepare("DELETE FROM tasks WHERE id = ?");

// Функция toTask() преобразует строку из БД в объект задачи:
// в SQLite логическое значение хранится как 0/1, а в JSON отдаём true/false.
function toTask(row) {
    if (!row) {
        return null;
    }

    return { ...row, completed: Boolean(row.completed) };
}

// Функция getAllTasks() (READ) возвращает все задачи.
// Сортировка по created_at по убыванию (новые сверху); id добавлен вторым ключом,
// потому что created_at хранится с точностью до секунды и может совпадать.
function getAllTasks() {
    return selectAll.all().map(toTask);
}

// Функция getTaskById() (READ) возвращает одну задачу или null, если её нет.
function getTaskById(id) {
    return toTask(selectById.get(id));
}

// Функция createTask() (CREATE) добавляет задачу и возвращает её уже с id и created_at.
function createTask({ title, description = null, completed = false }) {
    const result = insertTask.run(title, description, completed ? 1 : 0);

    return getTaskById(Number(result.lastInsertRowid)); // id только что созданной записи.
}

// Функция updateTask() (UPDATE) меняет только title, description и completed.
// Поля, которых нет в data, остаются прежними; id и created_at не меняются вообще,
// потому что их нет в SQL-запросе UPDATE. Возвращает null, если задачи нет.
function updateTask(id, data) {
    const current = getTaskById(id);

    if (!current) {
        return null;
    }

    const title = data.title !== undefined ? data.title : current.title;
    const description = data.description !== undefined ? data.description : current.description;
    const completed = data.completed !== undefined ? data.completed : current.completed;

    updateTaskById.run(title, description, completed ? 1 : 0, id);

    return getTaskById(id);
}

// Функция deleteTask() (DELETE) удаляет задачу.
// Возвращает true, если запись была удалена, и false, если такой задачи нет.
function deleteTask(id) {
    return deleteTaskById.run(id).changes > 0;
}

module.exports = { getAllTasks, getTaskById, createTask, updateTask, deleteTask };
