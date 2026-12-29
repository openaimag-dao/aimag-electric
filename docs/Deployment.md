# Деплой

## Vercel (рекомендуется)

1. Создайте PostgreSQL (Vercel Storage → Postgres, либо Neon/Supabase) — получите `DATABASE_URL`.
2. Залейте код на GitHub, импортируйте репозиторий в Vercel (Next.js определится автоматически).
3. Переменные окружения: `DATABASE_URL`, `NEXTAUTH_SECRET` (`openssl rand -base64 32`),
   `NEXTAUTH_URL=https://<проект>.vercel.app`. Задайте их для **всех** окружений
   (Production, Preview и Development) в Project Settings → Environment Variables —
   иначе preview-деплои веток падают с `Environment variable not found: DATABASE_URL`
   и `[next-auth][error][NO_SECRET]`.
4. Один раз для **новой пустой** базы: `npm run db:deploy`, затем
   `ADMIN_EMAIL=вы@компания.kz npm run admin:create` — пароль спросит на экране. Каталог загружается
   через `/admin/import`. `db:seed` и `db:reset` стирают данные и работают только с локальной базой.
5. Vercel соберёт и опубликует проект.

## Docker

```bash
export NEXTAUTH_SECRET=$(openssl rand -base64 32)   # без него compose не запустится
docker compose up --build
# web → :3000, PostgreSQL → :5432
# внутри контейнера web примените миграции:
docker compose exec web npx prisma migrate deploy
```

Образ использует `output: "standalone"` — минимальный рантайм без dev-зависимостей.

## Прод-чеклист

- [ ] `NEXTAUTH_SECRET` — уникальный секрет, не из примера.
- [ ] HTTPS + корректный `NEXTAUTH_URL`.
- [ ] Бэкапы PostgreSQL.
- [x] Connection pooling для serverless — `src/lib/prisma.ts` подставляет
      `connection_limit=3&pool_timeout=30` в `DATABASE_URL`, если они там не заданы
      (используйте Neon pooled-эндпоинт, `-pooler` в хосте).
- [ ] Мониторинг логов (логгер пишет JSON в stdout).
- [ ] Общий счётчик лимитов: применена миграция `20261228000000_rate_limit_bucket`
      (до неё лимиты считает каждый сервер отдельно, `/admin` об этом предупреждает).
- [ ] Журнал импорта и защита от дублей: применена миграция
      `20261228100000_import_journal_and_form_submission`.
- [ ] История цен и запрет цены ниже себестоимости: применена миграция
      `20261229000000_price_history_and_costs` — см. [Pricing.md](./Pricing.md).
- [ ] Сроки и стадии CRM: применена миграция `20261230000000_crm_deadlines` — см. [CRM.md](./CRM.md).
- [ ] Резервные копии снимаются и восстанавливаются — см. [Backup.md](./Backup.md).
- [ ] Turnstile: заданы оба ключа (без них — строгий лимит отправок и предупреждение в `/admin`).
- [ ] `npm run accounts:check` не находит опубликованных паролей — см. [Security.md](./Security.md).
