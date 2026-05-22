# Development and Rollback

Этот документ нужен для команды: где искать код, как проверять изменения и как безопасно откатываться, если после очередного изменения что-то сломалось.

## Карта проекта

```text
backend/
  config/                         Django settings, URLs, ASGI/WSGI
  apps/auth_api/                  вход, код подтверждения, роли пользователей
  apps/health/                    health-check API
  apps/workspace_api/
    models.py                     основные CRM-модели
    policies.py                   правила видимости и прав
    services.py                   сборка read payload для API
    mutation_services/            бизнес-операции изменения данных
    serializers.py                DRF serializers
    views.py                      API views
    urls.py                       workspace API routes
    tests.py                      backend regression tests

frontend/
  public/pages/                   исходные HTML-страницы
  public/assets/views/            partial views рабочего пространства
  public/assets/app/              runtime, features, stores, services
  public/assets/styles/           стили приложения
  public/assets/data/mock/        mock-данные для локального UI
  api/                            typed API tooling layer
  openapi/schema.json             OpenAPI schema
  types/generated/api.d.ts        generated TypeScript API types
  tests/e2e/                      Playwright tests
```

## Source of Truth

- Frontend-исходники живут в `frontend/public/`.
- Не править вручную `frontend/dist/`: это результат `npm.cmd run build`.
- Backend API routes смотреть в `backend/apps/*/urls.py`.
- OpenAPI/Swagger смотреть после запуска backend:
  - `http://127.0.0.1:8000/api/docs/swagger/`
  - `http://127.0.0.1:8000/api/schema/`
- Правила доступа искать в `backend/apps/workspace_api/policies.py`.
- Изменения данных искать в `backend/apps/workspace_api/mutation_services/`.
- Read payload и directory/list endpoints искать в `backend/apps/workspace_api/services.py`.

## Быстрый запуск

```powershell
cd C:\Users\sun1\Desktop\IkuCRM
.\build.cmd -SeedDemoData
```

Backend:

```powershell
cd C:\Users\sun1\Desktop\IkuCRM\backend
.\.venv\Scripts\python.exe manage.py runserver
```

Frontend:

```powershell
cd C:\Users\sun1\Desktop\IkuCRM\frontend
npm.cmd run dev
```

## Проверки перед сдачей

Backend:

```powershell
cd C:\Users\sun1\Desktop\IkuCRM\backend
.\.venv\Scripts\python.exe manage.py test
```

Frontend:

```powershell
cd C:\Users\sun1\Desktop\IkuCRM\frontend
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test:smoke
npm.cmd run test:e2e
```

Если `npm.cmd run build` или Playwright падают с sandbox access denied в Codex, запускать эти команды обычным PowerShell в папке проекта.

## Как безопасно откатывать

Сначала посмотреть историю:

```powershell
git log --oneline --graph --decorate --all
git status
```

Безопасный откат одного плохого коммита:

```powershell
git revert <commit_hash>
```

Это создаст новый коммит, который отменяет изменения. Такой способ подходит для общей ветки, потому что не переписывает историю.

Посмотреть старую версию без изменения текущей ветки:

```powershell
git switch --detach <commit_hash>
```

Вернуться обратно:

```powershell
git switch main
```

Забрать один файл из старой версии:

```powershell
git restore --source <commit_hash> -- path/to/file
```

Отменить только незакоммиченные изменения:

```powershell
git restore path/to/file
git restore --staged path/to/file
```

Не использовать `git reset --hard` на общей ветке без резервной копии и явного понимания последствий.

## Как искать, где сломалось

Если после серии коммитов появилась ошибка, удобно использовать `git bisect`.

```powershell
git bisect start
git bisect bad
git bisect good <known_good_commit>
```

На каждом шаге запускать минимальную проверку:

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py test
```

или для UI:

```powershell
cd frontend
npm.cmd run test:smoke
```

Отметить результат:

```powershell
git bisect good
git bisect bad
```

Завершить:

```powershell
git bisect reset
```

## Рекомендуемые контрольные точки истории

При восстановлении истории полезно пометить ключевые этапы тегами, чтобы команда могла быстро откатываться к стабильным состояниям:

```powershell
git tag milestone/backend-base <commit_hash>
git tag milestone/frontend-base <commit_hash>
git tag milestone/crm-core <commit_hash>
git tag milestone/documents-tasks <commit_hash>
git tag milestone/e2e-green <commit_hash>
git tag milestone/submission <commit_hash>
```

Теги не заменяют коммиты, но помогают быстро ответить: "где была рабочая версия до этой пачки изменений?"

## Что должно быть в восстановленной истории

История должна быть полезной для диагностики:

- ранние коммиты собирают базовую структуру и окружение;
- backend, frontend, API, роли, CRM-сущности и тесты появляются постепенно;
- крупные изменения разбиты по областям;
- после важных этапов есть проверочные коммиты с тестами;
- финальная версия соответствует текущему коду.

Не стоит делать много коммитов с одним и тем же финальным состоянием: по такой истории нельзя нормально понять, где появилась ошибка.
