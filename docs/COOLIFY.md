# Deploy na VPS com Coolify

Este app é um **Next.js** com **PostgreSQL**. No Coolify você sobe o banco e a aplicação no mesmo servidor (VPS).

## 1. Repositório no GitHub

Envie a pasta `marquise-confra-sorteio` para um repositório Git (GitHub, GitLab, etc.).

## 2. PostgreSQL no Coolify

1. No Coolify → **+ New Resource** → **Database** → **PostgreSQL**.
2. Anote usuário, senha, banco e **hostname interno** (ex.: `postgres-abc123`).
3. A URL interna costuma ser:
   ```text
   postgres://USUARIO:SENHA@HOST_INTERNO:5432/NOME_DB
   ```
4. As tabelas são criadas **automaticamente** no primeiro boot (`db/schema.sql`). Opcional: rodar manualmente:
   ```bash
   DATABASE_URL='...' npm run db:migrate
   ```

## 3. Aplicação no Coolify

1. **+ New Resource** → **Application** → conecte o repositório.
2. **Build Pack**: **Dockerfile** (usa o `Dockerfile` na raiz).
3. **Port**: `3000` (já exposto no Dockerfile).
4. **Environment Variables** (Production):

   | Variável | Valor |
   |----------|--------|
   | `DATABASE_URL` | URL **interna** do Postgres no Coolify — **obrigatório** |
   | `ADMIN_PIN` | PIN do painel admin (troque!) |
   | `COUNTDOWN_SECONDS` | `10` (ou outro) |

   Sem `DATABASE_URL`, o app usa `data/store.json` dentro do container. Cadastros e confras somem no redeploy e o upload de logo/capa pode retornar **404 Confra não encontrada**. Confirme em `GET /api/health` → `"storage": "postgres"` e `"db": "up"`.

5. Coloque app e Postgres na **mesma rede** do Coolify (padrão ao linkar serviços no mesmo projeto).
6. **Volume persistente** (recomendado): em Storages, monte `/app/data/uploads` no container. Logos e capas também ficam no PostgreSQL, então o upload sobrevive ao redeploy mesmo sem volume.
7. **Deploy**.

Depois do deploy, em **Admin → Confras e identidade visual** você cria cada ano, envia logo/capa e **ativa** a confra do evento.

## 4. Domínio e HTTPS

No Coolify, configure domínio (ex. `sorteio.marquise.com.br`) com Let's Encrypt.

Uso na festa:

- Tablets → `https://seudominio/cadastro`
- Telão → `https://seudominio/telao`
- Operação → `https://seudominio/admin`

## 5. Health check

Coolify pode usar: `GET /api/health` → `{ "status": "ok", "db": "up" }`.

## 6. Backup

No Coolify, faça backup periódico do volume do **PostgreSQL** (participantes e prêmios ficam lá).

## Teste local antes do deploy

```bash
docker compose up --build
```

Abra `http://localhost:3000`.

## Modo arquivo (sem Postgres)

Só para teste no notebook: rode `npm run dev` **sem** `DATABASE_URL`. Dados em `data/store.json` — **não use assim em produção no Coolify**.