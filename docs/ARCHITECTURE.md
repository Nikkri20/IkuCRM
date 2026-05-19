# Architecture

IkuCRM состоит из frontend-приложения, backend API и production-инфраструктуры.

## Поток данных

```text
Browser
  -> Vite frontend
  -> /api/*
  -> Django REST Framework
  -> Services / policies / mutation services
  -> SQLite or PostgreSQL
```

## Frontend

- `frontend/public/pages/` - HTML-страницы приложения.
- `frontend/public/assets/views/` - partial views рабочего пространства.
- `frontend/public/assets/app/` - UI-логика, feature-модули и сервисы.
- `frontend/public/assets/styles/` - стили приложения.
- `frontend/openapi/schema.json` - API-контракт.
- `frontend/types/generated/api.d.ts` - типы, сгенерированные из API-контракта.

## Backend

- `backend/config/` - настройки Django и маршрутизация проекта.
- `backend/apps/auth_api/` - вход, подтверждение и выдача сессии.
- `backend/apps/workspace_api/` - CRM-модели, API, политики доступа и бизнес-операции.
- `backend/apps/health/` - health-check.

## Runtime

- Локально backend может работать на SQLite.
- Production рассчитан на PostgreSQL, Gunicorn и nginx.
- `docker-compose.prod.yml` описывает production-связку.
