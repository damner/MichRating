# 01 — Каркас репозитория и деплой на GitHub Pages

Status: ready-for-agent

## Что сделать

- npm workspaces: `apps/web` и `packages/domain`, `.npmrc` с `install-strategy=linked`.
- `apps/web`: Vite + React + TypeScript + Tailwind, hash-роутинг, `base: "./"`.
- `packages/domain`: чистый TS-пакет, подключён к `apps/web` как workspace-зависимость.
- GitHub Actions: сборка и деплой на Pages из `main`.
- Репозиторий `damner/MichRating`, сайт — `https://damner.github.io/MichRating/`.

## Приёмка

`npm install`, `npm run build`, `npm test` проходят локально; после пуша сайт отдаёт
собранное приложение по ссылке.