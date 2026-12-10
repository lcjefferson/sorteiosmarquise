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
6. **Volume persistente** (opcional): em **Storages**, monte **`/app/data`** na aplicação. Com `DATABASE_URL`, logos/capas já persistem no Postgres; o volume só guarda cópia em disco.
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

## 6. Persistência após redeploy (checklist)

Para **cadastros, prêmios, confras, logos e capas** continuarem após cada deploy:

| O quê | Onde persiste | O que configurar no Coolify |
|--------|----------------|-----------------------------|
| Participantes, prêmios, sorteios | PostgreSQL | Serviço **PostgreSQL** com volume persistente (padrão do Coolify) |
| Confras (nome, ano, URLs) | PostgreSQL | `DATABASE_URL` na aplicação |
| **Imagens** (logo/capa enviadas) | PostgreSQL (`event_images`) | Mesmo `DATABASE_URL` — não depende só de pasta no container |
| Cache de arquivo (opcional) | Disco do container | Volume **`/app/data`** na aplicação (acelera leitura; o banco é a fonte da verdade) |

**Checklist antes da festa**

1. Existe recurso **PostgreSQL** no projeto.
2. A aplicação tem **`DATABASE_URL`** (URL interna, não pública).
3. `GET /api/health` → `"storage": "postgres"` e `"db": "up"`.
4. (Opcional) Storage na app: mount **`/app/data`**.
5. Backup agendado do **Postgres** no Coolify.

Sem `DATABASE_URL`, tudo fica em `data/store.json` **dentro do container**: some no redeploy e o upload pode dar **404**.

## 7. Backup

No Coolify, faça backup periódico do volume do **PostgreSQL**. Lá ficam participantes, prêmios, confras e as imagens (`event_images`).

## Teste local antes do deploy

```bash
docker compose up --build
```

Abra `http://localhost:3000`.

## Modo arquivo (sem Postgres)

Só para teste no notebook: rode `npm run dev` **sem** `DATABASE_URL`. Dados em `data/store.json` — **não use assim em produção no Coolify**.