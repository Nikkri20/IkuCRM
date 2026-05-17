# IkuCRM

IkuCRM - внутренняя CRM для юридической команды.

Проект помогает вести клиентов, юристов, регионы ответственности, документы, задачи, календарь-органайзер и журнал действий.

## Стек

- Backend: Django, Django REST Framework, drf-spectacular.
- Frontend: Vite, Alpine.js, Tailwind CSS.
- База данных: SQLite для локального запуска, PostgreSQL для production.
- Тесты: Django tests и Playwright e2e/smoke.
- Инфраструктура: Docker Compose, nginx, Gunicorn.

## Структура

```text
IkuCRM/
|-- backend/                  # Django API
|   |-- apps/
|   |-- config/
|   |-- manage.py
|   `-- requirements.txt
|-- frontend/                 # Vite + Alpine + Tailwind
|   |-- public/
|   |-- tests/e2e/
|   |-- openapi/
|   |-- types/
|   |-- package.json
|   `-- vite.config.mjs
|-- nginx/
|-- docs/
|-- docker-compose.yml
|-- docker-compose.prod.yml
|-- build.cmd
|-- build.ps1
`-- README.md
```

## Документация для команды

- [Architecture](docs/ARCHITECTURE.md) - схема слоев проекта.
- [Development and Rollback](docs/DEVELOPMENT_AND_ROLLBACK.md) - куда идти за изменениями, как проверять проект и как безопасно откатываться.
- [Frontend Source Of Truth](frontend/SOURCE_OF_TRUTH.md) - какие frontend-файлы являются исходниками.
- [Frontend Testing](frontend/TESTING.md) - frontend-проверки и Playwright.

## Быстрый запуск

```powershell
.\build.cmd
```

Полезные варианты:

```powershell
.\build.cmd -SeedDemoData
.\build.cmd -StartPostgres -SeedDemoData
.\build.cmd -SyncDeps
.\build.cmd -SkipMigrate
```

## Backend

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_demo_workspace --reset
.\.venv\Scripts\python.exe manage.py runserver
```

Основные адреса:

- `http://127.0.0.1:8000/api/health/`
- `http://127.0.0.1:8000/api/schema/`
- `http://127.0.0.1:8000/api/docs/swagger/`
- `http://127.0.0.1:8000/admin/`

## Frontend

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Локальный адрес:

- `http://127.0.0.1:4273`

## Тесты

```powershell
cd frontend
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test:smoke
```

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py test
```

## Локальные артефакты

В проекте не должны храниться локальные зависимости, сборки, временные базы, скриншоты, отчеты тестов и кеши:

- `frontend/node_modules/`
- `frontend/dist/`
- `frontend/test-results/`
- `frontend/screenshots/`
- `frontend/ui-screenshots/`
- `backend/.venv/`
- `backend/.env`
- `backend/*.sqlite3`
- `**/__pycache__/`
- `Мусор (системный)/`
