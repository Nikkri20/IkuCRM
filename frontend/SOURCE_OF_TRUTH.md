# Frontend Source Of Truth

## Главное правило

У фронтенда один живой источник правды:

- `frontend/public/`

Если браузер это рендерит, загружает или исполняет, менять это нужно здесь.

## Что редактировать

### Исходные страницы

- `public/pages/index.html` — исходная страница входа
- `public/pages/clients.html` — основной workspace shell
- `public/pages/lawyers.html` — alias-страница
- `public/pages/organizer.html` — alias-страница
- `public/pages/workspace.html` — legacy alias

### Runtime и UI

- `public/assets/app/**` — runtime, features, services
- `public/assets/entries/**` — browser entrypoints
- `public/assets/views/**` — workspace partial views
- `public/assets/styles/**` — live CSS
- `public/assets/runtime/**` — runtime tokens и browser boot helpers
- `public/assets/branding/**` — favicon, manifest, install branding
- `public/assets/icons/**` — иконки продукта
- `public/assets/data/mock/**` — mock-данные
- `public/assets/vendor/maps/**` — vendor runtime карты

## Что не редактировать как source

- `frontend/dist/**` — generated output после `npm run build`
- корневые shim-страницы:
  - `public/index.html`
  - `public/clients.html`
  - `public/lawyers.html`
  - `public/organizer.html`
  - `public/workspace.html`

Shim-страницы нужны для совместимости старых URL. Источник правды всё равно в `public/pages/`.

## Что находится вне public и зачем это нормально

Это не второй фронтенд, а build-time/tooling слой:

- `frontend/openapi/schema.json` — OpenAPI schema
- `frontend/types/generated/api.d.ts` — generated API typings
- `frontend/api/**` — typed API client и tooling

## Практическое правило

Если меняется:

- разметка страницы — идём в `public/pages/` или `public/assets/views/`
- поведение UI — идём в `public/assets/app/`
- стили — идём в `public/assets/styles/`
- favicon/manifest — идём в `public/assets/branding/`

Если хочется править `dist/`, почти наверняка выбрана не та папка.
