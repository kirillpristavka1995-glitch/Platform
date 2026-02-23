# Platform

Platform — это full-stack приложение для **динамического проектирования моделей данных** и работы с их записями через UI.

Проект состоит из:
- **Backend** на ASP.NET Core + EF Core + SQLite.
- **Frontend** на React + TypeScript + Vite + Tailwind CSS.

## Что умеет проект

- Создавать новые модели (C# классы) из интерфейса.
- Добавлять поля в модели, включая primitive-типы и reference-поля.
- Автоматически считывать метаданные моделей.
- Выполнять CRUD-операции над данными выбранной модели.
- Подтягивать lookup-значения для reference-полей (связи по `...Id`).

## Архитектура

```text
frontend (React, Vite)
   |
   | HTTP (axios)
   v
backend (ASP.NET Core Web API)
   |- MetadataService: читает C#-модели и возвращает метаданные
   |- CodeGenerationService: генерирует/изменяет C#-классы моделей
   |- DataController: универсальный CRUD через reflection + EF Core
   |- LookupController: данные для выпадающих списков reference-полей
   v
SQLite (dynamic.db)
```

## Требования

- **.NET SDK 10** (проект таргетит `net10.0`).
- **Node.js 20+** и npm.

## Быстрый старт

### 1) Запуск backend

```bash
cd backend
dotnet restore
dotnet run
```

По умолчанию backend доступен по адресу:
- `http://localhost:5030`
- Swagger: `http://localhost:5030/swagger`

### 2) Запуск frontend

В новом терминале:

```bash
cd frontend
npm install
npm run dev
```

Откройте адрес, который покажет Vite (обычно `http://localhost:5173`).

> Важно: frontend настроен на API `http://localhost:5030/api`, поэтому backend должен быть запущен на этом порту.

## Основные API endpoints

- `GET /api/metadata/models` — список моделей.
- `GET /api/metadata/models/{modelName}` — метаданные модели.
- `POST /api/codegeneration/create-model` — создать модель.
- `POST /api/codegeneration/add-property` — добавить поле в модель.
- `GET /api/data/{model}` — получить все записи модели.
- `POST /api/data/{model}` — создать запись.
- `PUT /api/data/{model}/{id}` — обновить запись.
- `DELETE /api/data/{model}/{id}` — удалить запись.
- `GET /api/lookup/{model}` — lookup-значения (`Id` + display).

## Структура репозитория

```text
.
├─ backend/
│  ├─ Controllers/
│  ├─ Data/
│  ├─ DTOs/
│  ├─ Models/
│  ├─ Services/
│  └─ Program.cs
├─ frontend/
│  ├─ src/
│  └─ package.json
└─ README.md
```

## Примечания

- Файл SQLite базы находится в `backend/dynamic.db`.
- Сгенерированные модели хранятся в `backend/Models`.
- Для корректной работы динамически добавленных моделей может потребоваться перезапуск backend после изменений модели/полей.
