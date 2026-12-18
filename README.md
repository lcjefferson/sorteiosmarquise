# Confra da Sede 2026 — Sorteios (Grupo Marquise)

Sistema web para cadastro na entrada (tablets), painel administrativo e telão com contagem regressiva.

**Produção:** VPS com **[Coolify](docs/COOLIFY.md)** + **PostgreSQL**.  
**Desenvolvimento:** `npm run dev` sem `DATABASE_URL` usa arquivo local `data/store.json`.

## Funcionalidades

| Tela | URL | Uso |
|------|-----|-----|
| Início | `/` | Links rápidos |
| Cadastro | `/cadastro` | Tablets (nome, setor, empresa/filial, telefone) |
| Telão | `/telao` | Projetor em tela cheia (F11) |
| Admin | `/admin` | Confras (nome, ano, logo, capa), prêmios, lista, CSV, sorteios |

- Várias **confras** (ex.: um por ano); só a **ativa** recebe cadastros e sorteios.
- Participação só com cadastro na entrada.
- Uma vitória por pessoa; telefone duplicado bloqueado.
- Contagem regressiva no telão antes de revelar o ganhador.

## Consulta de CPF (opcional)

Desativada por padrão. No `/admin`, em **Consulta de CPF**, informe a chave da [apicpf.com](https://www.apicpf.com/docs) e ative. No `/cadastro`, o nome é preenchido pelo CPF e não pode ser alterado (o servidor também usa o nome da API). Só se o CPF não for encontrado ou a consulta falhar a pessoa digita o nome.

A chave é global (vale para todas as confras), fica no banco (`app_settings`, ou `data/settings.json` em dev) e nunca é enviada ao navegador. A rota de consulta é pública, limitada a 30 consultas por minuto, e devolve apenas o nome. Considere a LGPD antes de ativar.

## Onde os dados ficam

| Ambiente | Armazenamento |
|----------|----------------|
| **Coolify / VPS** | PostgreSQL: participantes, prêmios, confras, telão e **imagens** (`event_images`) |
| **Dev local** | `data/store.json` + `data/uploads/` (se `DATABASE_URL` estiver vazio) |

Em produção, **`DATABASE_URL` é obrigatório** para os dados sobreviverem ao redeploy. Confirme: `GET /api/health` → `"storage": "postgres"` e `"db": "up"`.

## Deploy Coolify (resumo)

Guia completo: **[docs/COOLIFY.md](docs/COOLIFY.md)**

1. Suba o código no GitHub.
2. No Coolify: recurso **PostgreSQL**.
3. Nova **Application** → build **Dockerfile** → porta **3000**.
4. Variáveis: `DATABASE_URL` (URL interna do Postgres), `ADMIN_PIN`, `COUNTDOWN_SECONDS`.
5. Domínio + HTTPS no Coolify.

Tabelas criadas automaticamente no boot (`db/schema.sql`).

## Teste local com Docker

```bash
docker compose up --build
```

→ `http://localhost:3000`

## Desenvolvimento sem Docker

```bash
npm install
copy .env.example .env.local
npm run dev
```

Com `DATABASE_URL` apontando para um Postgres local, usa o mesmo schema da produção.

## Variáveis de ambiente

| Variável | Obrigatório (VPS) | Descrição |
|----------|-------------------|-----------|
| `DATABASE_URL` | Sim | Connection string PostgreSQL |
| `ADMIN_PIN` | Sim | PIN do `/admin` |
| `COUNTDOWN_SECONDS` | Não | Padrão 10 |

## Stack

Next.js 15 (standalone Docker), PostgreSQL (`postgres`), SSE no telão.