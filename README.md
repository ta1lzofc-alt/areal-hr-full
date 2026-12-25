# Учёт сотрудников (areal-hr_ext-test)

Веб-приложение для специалиста по кадрам: учёт сотрудников в нескольких организациях.

## Технологии

- Draw.io — схема базы данных (`docs/db-schema.drawio`)
- Git / GitHub
- Vue.js 3.5 / Quasar / Vite — frontend (`app/`)
- Node.js 22 / NestJS 10 — backend (`api/`), пакеты: `pg`, `node-pg-migrate`, `@nestjs/passport`, `joi`
- PostgreSQL 17
- Nginx
- Docker / Docker Compose
- VitePress — документация

Взаимодействие frontend и backend — через REST API. Все артефакты хранятся в одном репозитории.

## Выбранный инструментарий

| Параметр | Используемая система / инструмент |
| --- | --- |
| ОС | Windows 11 LTSC |
| IDE | WebStorm (альтернатива: VS Code + DBeaver) |
| PostgreSQL | Docker-контейнер `postgres:17` (при реальной эксплуатации — установка в ОС) |
| Node.js | 22 LTS |
| Работа с Git | консоль и встроенные средства IDE |

## Структура проекта

```
areal-hr_ext-test/
├── api/                  # backend (NestJS)
│   ├── migrations/       # миграции node-pg-migrate
│   └── src/
├── app/                  # frontend (Vue + Quasar)
├── containers/
│   ├── api/Dockerfile
│   └── app/Dockerfile
├── docs/                 # документация и схема БД (db-schema.drawio)
├── .env.example
├── .gitignore
├── docker-compose.yml
└── README.md
```

## Быстрый старт

```bash
cp .env.example .env            # при необходимости изменить значения
docker compose up -d db         # поднять PostgreSQL

cd api
npm install
npm run migrate:up              # применить миграции
npm run start:dev               # API на http://localhost:3000
```

Запуск всего окружения в контейнерах: `docker compose up -d --build`.

Переменные окружения `api` читаются из `.env` в корне репозитория (`DATABASE_URL`, `API_PORT`).

## Схема базы данных

Файл `docs/db-schema.drawio` открывается на [app.diagrams.net](https://app.diagrams.net) или в плагине Draw.io для IDE.

В таблице `employees` паспортная серия хранится в `char(4)`, номер — в `char(6)`.

Таблицы: `users`, `organizations`, `departments` (вложенность через `parent_id`), `positions`, `employees`, `files` (сканы паспорта, несколько на сотрудника), `hr_operations`, `change_history`. Во всех таблицах, кроме истории изменений, используется мягкое удаление (`deleted_at`).

## REST API (неделя 2)

| Метод | URL | Действие |
| --- | --- | --- |
| GET | `/organizations`, `/departments`, `/positions` | список (без удалённых) |
| GET | `/<ресурс>/:id` | одна запись |
| POST | `/<ресурс>` | создание |
| PUT | `/<ресурс>/:id` | обновление |
| DELETE | `/<ресурс>/:id` | мягкое удаление (`deleted_at`) |

Список отделов можно фильтровать: `GET /departments?organization_id=1`.

## Основные команды Git

```bash
git init                              # создать репозиторий
git clone <url>                       # клонировать репозиторий
git status                            # состояние рабочей копии
git add <файл>                        # добавить файл в индекс (git add . — всё)
git commit -m "feat: сообщение"       # зафиксировать изменения
git log --oneline --graph             # история коммитов
git diff                              # изменения, не добавленные в индекс
git branch                            # список веток
git switch -c feature/crud            # создать ветку и перейти в неё
git switch main                       # переключиться на ветку
git merge feature/crud                # влить ветку в текущую
git remote add origin <url>           # привязать удалённый репозиторий
git push -u origin main               # отправить изменения (первый раз)
git push                              # отправить изменения
git pull                              # получить и применить изменения
git restore <файл>                    # отменить изменения в файле
git restore --staged <файл>           # убрать файл из индекса
git stash / git stash pop             # временно спрятать / вернуть изменения
```

Договорённость по сообщениям коммитов: `тип: краткое описание`, где тип — `feat`, `fix`, `docs`, `chore`, `refactor`. Коммиты небольшие, по одной логической задаче.

В IDE (WebStorm): `Ctrl+K` — коммит, `Ctrl+Shift+K` — push, `Ctrl+T` — pull, панель Git — ветки и история.



## REST API (неделя 3)\n\nДобавлены CRUD-ресурсы:\n\n| Метод | URL | Действие |\n| --- | --- | --- |\n| GET/POST/PUT/DELETE | `/employees` и `/employees/:id` | сотрудники; мягкое удаление |\n| GET/POST/PUT/DELETE | `/files` и `/files/:id` | метаданные файлов сотрудников |\n| GET/POST/PUT/DELETE | `/hr-operations` и `/hr-operations/:id` | кадровые операции |\n| GET | `/change-history` и `/change-history/:id` | просмотр истории изменений |\n\nДля списков поддерживаются `include_deleted=true`; для файлов и кадровых операций также `employee_id`. История фильтруется параметрами `entity_type` и `entity_id`. История сотрудников не сохраняет значения паспортных реквизитов.\n\nФайловый CRUD на данном этапе хранит метаданные и путь `file_path`; физическая загрузка/выдача файлов через multipart и файловое хранилище не реализованы.\n

## Идентификация, аутентификация и авторизация (этап 6)

- Идентификация выполняется по уникальному `login` из таблицы `users`.
- Аутентификация: `POST /auth/login` проверяет пароль и возвращает JWT Bearer-токен.
- Пароли хранятся как salted scrypt-хеши; исходный пароль и хеш не возвращаются API.
- Первичная настройка: `POST /auth/bootstrap` создаёт первого администратора. Маршрут доступен только пока нет активных пользователей.
- `GET /auth/me` возвращает профиль текущего пользователя.
- `POST /auth/users` создаёт пользователя (только роль `admin`).
- Все остальные API-маршруты требуют `Authorization: Bearer <token>`.
- Роли: `admin` и `hr_manager`. Операции CRUD доступны аутентифицированным ролям; создание пользователей ограничено администратором.
- Срок действия токена задаётся `JWT_EXPIRES_IN` (по умолчанию 8 часов), секрет — `JWT_SECRET`.

Пример первичной настройки:

```bash
curl -X POST http://localhost:3000/auth/bootstrap \
  -H 'Content-Type: application/json' \
  -d '{"last_name":"Администратор","first_name":"Системный","login":"admin","password":"ChangeThisPassword123"}'
```

Вход:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"login":"admin","password":"ChangeThisPassword123"}'
```

Перед эксплуатацией задайте длинный случайный `JWT_SECRET`, смените демонстрационный пароль и используйте HTTPS. Первичную настройку следует выполнять в закрытом сетевом контуре. Для production рекомендуется ограничить доступ к `POST /auth/bootstrap` сетевым уровнем на время установки.

## Docker Compose (этапы 7–8)

Подготовлены `docker-compose.yml`, `containers/api/Dockerfile` и `containers/app/Dockerfile`. Compose поднимает PostgreSQL 17, API и Nginx frontend; данные PostgreSQL сохраняются в volume `pgdata`. API ждёт готовности БД и применяет миграции перед стартом.

```bash
cp .env.example .env
# Обязательно замените JWT_SECRET и POSTGRES_PASSWORD в .env
docker compose config
docker compose up -d --build
docker compose ps
docker compose logs -f api
```

Адреса: frontend — http://localhost:8080, API — http://localhost:3000. Остановка: `docker compose down`; с удалением данных БД: `docker compose down -v` (необратимо).

Для локальной разработки API без контейнера:

```bash
cd api
npm install
npm run migrate:up
npm run start:dev
```

## Документация проекта (этап 9)

- Краткое описание, стек, запуск и структура — этот README.
- Подробная документация API, модели доступа, схема БД, эксплуатация и проверка — `docs/PROJECT.md`.
- ER-диаграмма — `docs/db-schema.drawio`.

### Ограничения текущей версии

Frontend пока является статической заглушкой Nginx, а не полноценным Vue/Quasar интерфейсом. CRUD файлов работает с метаданными и путями, но не загружает бинарные файлы. В проекте нет автоматических интеграционных тестов и готового UI для входа. Поэтому backend и контейнерная инфраструктура подготовлены, но утверждать, что весь HR-продукт полностью завершён, было бы творческой фантазией.
