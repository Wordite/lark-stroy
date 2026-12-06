# Ларк Строй

Сайт строительной компании на Next.js, админка на React/Vite и API на NestJS с PostgreSQL и Prisma.

## Развёртывание

Понадобятся Linux-сервер с Docker Engine и Docker Compose v2, копия репозитория и три DNS-имени. Укажите IP сервера в DNS для сайта, админки и API. Освободите и откройте входящие TCP-порты 80 и 443 для Caddy. Caddy получает и обновляет сертификаты HTTPS автоматически.

### 1. Получите код и настройте окружение

```bash
git clone https://github.com/Wordite/lark-stroy.git
cd lark-stroy
umask 077
cp .env.example .env
openssl rand -hex 32
openssl rand -hex 32
openssl rand -hex 24
```

Запишите три отдельных результата в `POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET` и `ADMIN_PASSWORD`. Пароль PostgreSQL подставляется в URL подключения, поэтому используйте шестнадцатеричную строку из команды выше. В `SITE_HOST`, `ADMIN_HOST` и `API_HOST` укажите только DNS-имена, без схемы и пути. Укажите email первого администратора в `ADMIN_EMAIL`. Для отправки кодов входа, восстановления пароля и уведомлений заполните параметры `SMTP_*`.

### 2. Запустите сервисы

```bash
docker compose -f compose.prod.yml up -d --build
docker compose -f compose.prod.yml ps -a
```

Сервис `migrate` применяет миграции Prisma и завершается с кодом 0. API запускается после миграций. При сборке сайта требуется доступ к npm и Google Fonts.

Для новой базы создайте роли и первого администратора отдельной командой:

```bash
docker compose -f compose.prod.yml run --rm migrate \
  ./node_modules/.bin/tsx prisma/seed.ts --admin-only
```

Войдите на `https://<ADMIN_HOST>` и заполните контент. Для переноса действующего сайта подготовьте копию PostgreSQL и соответствующих файлов `/app/uploads` из исходного развёртывания. Восстановите оба набора данных до первого запуска API. Существующие учётные записи переносятся вместе с базой.

### 3. Проверьте развёртывание

```bash
curl -fsS https://api.lark-stroy.ru/api/health
docker compose -f compose.prod.yml logs --tail=100 migrate backend frontend admin caddy
```

Подставьте свой домен API. В ответе проверки ожидаются `"status":"ok"` и `"database":"connected"`. Откройте сайт и админку по HTTPS и проверьте вход.

## Обновление

Перед обновлением сохраните резервные копии PostgreSQL и тома `backend_uploads`. Затем выполните:

```bash
git pull --ff-only
docker compose -f compose.prod.yml up -d --build
docker compose -f compose.prod.yml ps -a
```

Данные находятся в именованных томах `postgres_data` и `backend_uploads`. Caddy хранит сертификаты в `caddy_data`. Команда `docker compose down -v` удаляет тома. При смене доменов пересоберите образы сайта и админки, поскольку их публичные URL задаются на этапе сборки.
