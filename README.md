# Cardsapp

A modern web application for managing and studying flashcards. Built with a focus on a clean user interface, seamless deployment, and reliable infrastructure.

## Tech Stack

- **Backend:** Python 3.9 (Docker) / 3.10 (CI), Django 4.2
- **Database:** MariaDB 11.4 (auto-fallback to SQLite for tests)
- **Frontend:** React 18, Vite 6, Tailwind CSS v4, shadcn/ui
- **Auth:** Clerk (OAuth) + custom JWT (HS256)
- **Infrastructure:** Docker & Docker Compose, nginx, Cloudflare Tunnel, OpenTofu (local deployment)
- **CI/CD:** GitHub Actions (Flake8 lint, Pytest, self-hosted auto-deploy)

---

# Startup Guide

Two ways to start the stack locally:

| | Docker Compose only | OpenTofu (recommended) |
|---|---|---|
| Secrets | you write them by hand | generated automatically |
| One command | `docker compose up -d --build` | `tofu apply` |
| Docker network | created by you | created by the module |
| Health wait | manual | built in |

Both paths end with the same running stack — `docker-compose.yml` stays the source of truth for how the three services run.

## Prerequisites

- **Docker** 20.10 or newer, with the **Compose v2 plugin** (`docker compose version` must print `v2.x`)
- **OpenTofu** 1.7 or newer (only for the OpenTofu path) — <https://opentofu.org/docs/intro/install/>
- **Git**

```bash
git clone git@github.com:krluke/Cardsapp.git
cd Cardsapp
```

---

## Path 1 — OpenTofu (recommended)

OpenTofu generates the secrets, renders the env files, creates the Docker network, and then drives `docker compose` for you. Nothing is created in the cloud: the stack runs on the machine where you execute `tofu apply`.

### 1. Install OpenTofu

```bash
# Arch / CachyOS
sudo pacman -S --needed opentofu
tofu version

# or the official standalone binary
TOFU_VERSION=1.8.8
curl -LO "https://github.com/opentofu/opentofu/releases/download/v${TOFU_VERSION}/tofu_${TOFU_VERSION}_linux_amd64.zip"
unzip tofu_*.zip -d ~/.local/bin
tofu version
```

### 2. Provide the Clerk keys

Only two values are genuinely external — everything else is generated.

```bash
cd infra/tofu
cp terraform.tfvars.example terraform.tfvars
$EDITOR terraform.tfvars      # set clerk_secret_key (sk_...) and clerk_publishable_key (pk_...)
```

Prefer environment variables over a file? Both are supported:

```bash
export TF_VAR_clerk_secret_key='sk_test_...'
export TF_VAR_clerk_publishable_key='pk_test_...'
```

### 3. Apply

```bash
tofu init
tofu plan
tofu apply
```

`tofu apply` performs the following, in order:

1. generates the MariaDB / Django / JWT secrets
2. renders `.generated/env`, `.generated/env.frontend` and `.generated/secrets.env`
3. installs `.env` into the repo root (plus a legacy `.env.frontend`; previous copies are backed up as `.env.bak.<timestamp>`)
4. installs `/tmp/env/secrets` (an absolute `env_file` that `docker-compose.yml` requires)
5. creates the external Docker network `cardsapp-net`
6. runs `docker compose up -d --build`
7. waits for `GET /api/health` to succeed, then prints the URL

```bash
tofu output app_url     # http://localhost:8080
```

Open <http://localhost:8080> and sign in with Clerk.

### 4. Day-to-day with OpenTofu

| Task | Command |
|---|---|
| Show the plan | `tofu plan` |
| Rebuild and restart after a code change | `tofu apply -replace=terraform_data.compose` |
| Restart without rebuilding images | set `build_images = false`, then `tofu apply -replace=terraform_data.compose` |
| Force a redeploy | change `redeploy_token` in `terraform.tfvars` |
| Show generated secrets | `tofu output -json generated_secrets` |
| Stop and remove the stack (keeps the database) | `tofu destroy` |
| Stop and delete the database too | set `purge_data_on_destroy = true`, run `tofu apply`, then `tofu destroy` |

> `tofu destroy` keeps `db_data/` unless `purge_data_on_destroy = true`. That directory is created by the MariaDB container and is usually root-owned, so removing it may need `sudo rm -rf db_data`.

---

## Path 2 — Docker Compose only

Use this when you do not want OpenTofu and prefer to manage the env files yourself.

### 1. Create the env files

```bash
cp .env.example .env
$EDITOR .env              # see the variable table below
```

`.env` must contain `VITE_CLERK_PUBLISHABLE_KEY` — Compose passes it to the frontend build as a build argument. A `.env.frontend` file is **not** needed by Compose; it is only generated for backwards compatibility.

`docker-compose.yml` also loads an absolute `env_file` for the backend, so it must exist or `docker compose` refuses to start:

```bash
mkdir -p /tmp/env
cp .env /tmp/env/secrets   # keep the same values; add CLERK_SECRET_KEY if needed
chmod 600 /tmp/env/secrets
```

### 2. Create the Docker network (one-time)

```bash
docker network create cardsapp-net
```

This external network persists across `docker compose down`, so internal DNS stays stable and the tunnel reconnects faster.

### 3. Start the application

```bash
docker compose up -d --build
```

The backend container runs `migrate → collectstatic → gunicorn` as a single command on start-up.

### 4. Verify

```bash
curl http://localhost:5000/api/health     # {"status": "ok"}
curl -I http://localhost:8080             # HTTP/1.1 200 OK
```

---

## Access

| Service | URL |
|---|---|
| Frontend (nginx) | <http://localhost:8080> |
| Backend API | <http://localhost:5000> |
| Health check | <http://localhost:5000/api/health> |

The frontend nginx container proxies `/api/` to the backend, so the app only needs port 8080 from a browser's point of view.

## Environment variables

| Variable | Used by | Description |
|---|---|---|
| `MARIADB_ROOT_PASSWORD` | db | MariaDB root password |
| `MARIADB_PASSWORD` | db, backend | Password for `flashcard_user` |
| `SECRET_KEY` | backend | Django secret key |
| `JWT_SECRET_KEY` | backend | JWT authentication secret |
| `ALLOWED_HOSTS` | backend | Comma-separated allowed hosts (add your LAN IP for device testing) |
| `CLERK_SECRET_KEY` | backend | Clerk API secret key (`sk_...`) |
| `CLERK_ISSUER` | backend | Clerk instance issuer URL |
| `VITE_CLERK_PUBLISHABLE_KEY` | frontend build | Clerk publishable key (`pk_...`), baked in at **build** time |
| `DEBUG` | backend | Set to `False` for production |
| `GMAIL_USER` / `GMAIL_PASS` | backend | Legacy mail settings, unused by the current code |
| `ADMIN_API_KEY` | backend | Legacy admin key, unused by the current code |
| `CLOUDFLARE_TOKEN` | tunnel | Token for the optional Cloudflare Tunnel |

Generate your own secrets with:

```bash
python3 -c "import secrets; print(secrets.token_hex(32))"
```

## Stop and reset

```bash
docker compose down          # stop db + backend + frontend (database data is kept)
docker compose down -v       # also remove named volumes
sudo rm -rf db_data          # remove the MariaDB bind mount (root-owned)
```

---

## Optional: Cloudflare Tunnel

The tunnel runs independently of compose so compose restarts never touch it.

**Systemd (production):**

```bash
sudo cp infra/cloudflared.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now cloudflared
```

**Docker run (quick start):**

```bash
. .env && docker run -d --restart always \
  --name cloudflare-tunnel \
  --network cardsapp-net \
  -e TUNNEL_TOKEN="$CLOUDFLARE_TOKEN" \
  cloudflare/cloudflared:latest \
  tunnel --no-autoupdate run
```

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `docker compose` fails with `env file /tmp/env/secrets not found` | create it (`cp .env /tmp/env/secrets`) — the OpenTofu path does this automatically |
| `network cardsapp-net declared as external, but could not be found` | `docker network create cardsapp-net` — the OpenTofu path does this automatically |
| MariaDB logs `Access denied for user 'flashcard_user'` | the password in `db_data/` no longer matches `.env` (usually a lost `terraform.tfstate`). Restore the old `.env`, rotate the DB user with the original password (`ALTER USER ... IDENTIFIED BY ...` — see `infra/tofu/README.md`), or delete the data (`sudo rm -rf db_data`) and start over |
| Port 8080 already in use | stop the other process, or change the `"8080:80"` mapping in `docker-compose.yml` (and `app_port` in `infra/tofu/terraform.tfvars`) |
| Frontend renders without Clerk | the publishable key is missing at **build** time — set `VITE_CLERK_PUBLISHABLE_KEY` and rebuild (`docker compose up -d --build frontend`) |
| Backend health check never passes | `docker compose logs -f backend` — usually a missing migration or an invalid `SECRET_KEY` |

---

## Development Commands

### Docker

```bash
docker compose up -d                      # Start all services
docker compose ps                         # Service status
docker compose logs -f backend            # Backend logs
docker compose logs -f frontend           # nginx logs
docker compose up -d --build frontend     # Rebuild just the frontend
docker compose exec backend python manage.py migrate
```

### Backend (from `backend/`)

```bash
python manage.py runserver                          # Dev server (port 5000)
python manage.py makemigrations && python manage.py migrate --noinput
flake8 . --count --select=E9,F63,F7,F82 --show-source --statistics  # Lint
python -m pytest backend/tests/                     # Run all tests
python -m pytest backend/tests/test_full_flow.py -v # Single test file
```

### Frontend (from `frontend/`)

```bash
npm ci                # Install dependencies
npm run dev           # Vite dev server (port 5173)
npm run build         # Production build
npm run lint          # ESLint
```

## Features

- **Authentication:** Clerk OAuth + custom JWT, sign-up/login with email or username
- **Flashcard Editor:** WYSIWYG canvas-based card creation with templates (blank, title/subtitle, QA, cloze), image upload
- **Folder System:** Public/private folders with like/favorite functionality, global browse
- **Spaced Repetition (SRS):** SM-2 algorithm for optimized review scheduling. Editing a card never resets its review history.
- **Search:** Live search as you type across the current folder list or public cards
- **Import/Export:** Export/import folders as JSON
- **i18n:** Japanese and English, switchable from UI
- **Themes:** 20 built-in themes (Sand & Cream, Dark, Blue, Sakura, Forest, Autumn, Nord, Lavender, Matcha, Sunset, Monochrome, Ocean, Cyberpunk, Wabi-Sabi, Eclipse, Midnight, Shadow, Polar, Amethyst, Moss), switchable from the Theme tab
- **OS-style UI:** folder tabs, framed window, square folder/card tiles
- **Responsive UI:** Clean, intuitive React-based design
- **Health check:** `GET /api/health` for the deploy pipeline
- **CI/CD:** Auto-lint, test, and deploy on push to main

## Roadmap

- Administrator page with user reports and website management
- Report function to flag inappropriate public card sets
- Batch creation from Google Sheets or Excel layouts
- Learning mode with progress tracking
