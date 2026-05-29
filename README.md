<div align="center">
  <img src="frontend/public/assets/icons/crm-logo-mark.svg" width="88" alt="IkuCRM logo">

  <h1>IkuCRM</h1>

  <p>
    Внутренняя CRM для юридической команды: клиенты, юристы, регионы ответственности,
    документы, задачи, календарь-органайзер и журнал действий.
  </p>

  <p>
    <a href="https://github.com/Nikkri20/IkuCRM/actions/workflows/backend-ci.yml">
      <img alt="Backend CI" src="https://img.shields.io/github/actions/workflow/status/Nikkri20/IkuCRM/backend-ci.yml?branch=main&label=backend%20ci&style=for-the-badge&color=0fb1bc">
    </a>
    <a href="https://github.com/Nikkri20/IkuCRM/actions/workflows/frontend-ci.yml">
      <img alt="Frontend CI" src="https://img.shields.io/github/actions/workflow/status/Nikkri20/IkuCRM/frontend-ci.yml?branch=main&label=frontend%20ci&style=for-the-badge&color=0fb1bc">
    </a>
    <img alt="Project color" src="https://img.shields.io/badge/project%20color-0FB1BC-0fb1bc?style=for-the-badge">
  </p>

  <p>
    <img alt="Django" src="https://img.shields.io/badge/Django-5.1-0fb1bc?style=for-the-badge&logo=django&logoColor=white">
    <img alt="DRF" src="https://img.shields.io/badge/DRF-3.15-0fb1bc?style=for-the-badge">
    <img alt="Vite" src="https://img.shields.io/badge/Vite-6.3-0fb1bc?style=for-the-badge&logo=vite&logoColor=white">
    <img alt="Alpine.js" src="https://img.shields.io/badge/Alpine.js-3.15-0fb1bc?style=for-the-badge&logo=alpinedotjs&logoColor=white">
    <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-3.4-0fb1bc?style=for-the-badge&logo=tailwindcss&logoColor=white">
    <img alt="Playwright" src="https://img.shields.io/badge/Playwright-e2e-0fb1bc?style=for-the-badge&logo=playwright&logoColor=white">
    <img alt="Docker" src="https://img.shields.io/badge/Docker-Compose-0fb1bc?style=for-the-badge&logo=docker&logoColor=white">
  </p>
</div>

## О проекте

IkuCRM помогает юридической команде держать рабочее пространство в одном месте: клиентские карточки, ответственных юристов, документы, задачи, календарь и историю действий. Проект разделен на Django API, frontend-приложение на Vite/Alpine.js и production-инфраструктуру на Docker Compose.

## Проект в цифрах

<div align="center">
  <table>
    <tr>
      <th align="left">Метрика</th>
      <th align="right">Значение</th>
    </tr>
    <tr>
      <td>Файлы в репозитории</td>
      <td align="right">250+</td>
    </tr>
    <tr>
      <td>Строки исходников и конфигурации</td>
      <td align="right">33k+</td>
    </tr>
    <tr>
      <td>Backend-приложения Django</td>
      <td align="right">5</td>
    </tr>
    <tr>
      <td>Playwright e2e/spec файлы</td>
      <td align="right">13</td>
    </tr>
    <tr>
      <td>Python-классы</td>
      <td align="right">150+</td>
    </tr>
    <tr>
      <td>Python-функции</td>
      <td align="right">260+</td>
    </tr>
  </table>
</div>

## Стек

<div align="center">
  <table>
    <tr>
      <th align="left">Слой</th>
      <th align="left">Технологии</th>
    </tr>
    <tr>
      <td>Backend</td>
      <td>Django 5.1, Django REST Framework, drf-spectacular</td>
    </tr>
    <tr>
      <td>Frontend</td>
      <td>Vite 6, Alpine.js, Tailwind CSS</td>
    </tr>
    <tr>
      <td>Database</td>
      <td>SQLite локально, PostgreSQL для production</td>
    </tr>
    <tr>
      <td>Tests</td>
      <td>Django tests, Playwright e2e/smoke</td>
    </tr>
    <tr>
      <td>Infra</td>
      <td>Docker Compose, nginx, Gunicorn</td>
    </tr>
  </table>
</div>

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

<div align="center">
  <table>
    <tr>
      <th align="left">Документ</th>
      <th align="left">Зачем нужен</th>
    </tr>
    <tr>
      <td><a href="docs/ARCHITECTURE.md">Architecture</a></td>
      <td>Слои проекта, поток данных и runtime-схема.</td>
    </tr>
    <tr>
      <td><a href="docs/DEVELOPMENT_AND_ROLLBACK.md">Development and Rollback</a></td>
      <td>Как проверять проект, искать изменения и безопасно откатываться.</td>
    </tr>
    <tr>
      <td><a href="frontend/SOURCE_OF_TRUTH.md">Frontend Source Of Truth</a></td>
      <td>Какие frontend-файлы являются исходниками.</td>
    </tr>
    <tr>
      <td><a href="frontend/TESTING.md">Frontend Testing</a></td>
      <td>Frontend-проверки, smoke и Playwright e2e.</td>
    </tr>
  </table>
</div>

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

Frontend:

```powershell
cd frontend
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test:smoke
npm.cmd run test:e2e
```

Backend:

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
