# Local test deployment with OpenTofu

This module runs Cardsapp on the machine where `tofu apply` is executed. It does
not create cloud resources. OpenTofu generates the secrets and env files, then
drives `docker compose` — the compose file stays the source of truth for how the
three services run.

Use it to get a repeatable local instance with one command, and as the template
for a cloud module later (only the compute resource changes; the env rendering
stays the same).

## What it manages

| Resource | Purpose |
|---|---|
| `random_password` ×4 | MariaDB root/user passwords, Django `SECRET_KEY`, JWT secret |
| `local_file` ×3 | Renders `.generated/env`, `.generated/env.frontend`, `.generated/secrets.env` |
| `terraform_data.install_env` | Copies the rendered files into place, backing up existing ones |
| `terraform_data.docker_network` | Ensures the external `cardsapp-net` network exists (compose requires it) |
| `terraform_data.compose` | `docker compose up -d --build`, waits for `/api/health`, and runs `docker compose down` on destroy |

It does **not** manage images, containers, or volumes individually; `docker
compose` does. That is intentional — the Docker provider cannot apply a compose
file, and re-implementing compose semantics in HCL would drift from production.

## Prerequisites

This machine currently has neither Docker nor OpenTofu installed.

### Arch / CachyOS: Docker

```bash
sudo pacman -S --needed docker docker-compose
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"   # log out and back in (or run `newgrp docker`)
docker compose version            # must print v2.x
```

If `docker compose` is not a known subcommand, expose the plugin:

```bash
mkdir -p ~/.docker/cli-plugins
ln -sf /usr/bin/docker-compose ~/.docker/cli-plugins/docker-compose
```

### OpenTofu

Use the official standalone binary (check the latest release first):

```bash
TOFU_VERSION=1.8.8
curl -LO "https://github.com/opentofu/opentofu/releases/download/v${TOFU_VERSION}/tofu_${TOFU_VERSION}_linux_amd64.zip"
unzip tofu_*.zip -d ~/.local/bin
tofu version
```

## First run

```bash
cd infra/tofu
cp terraform.tfvars.example terraform.tfvars
$EDITOR terraform.tfvars          # fill in the two Clerk keys

tofu init
tofu plan
tofu apply
tofu output app_url               # http://localhost:8080
```

`tofu apply` blocks until the backend health check passes, then prints the URL.
Open it and sign in with Clerk.

If you prefer not to put the secret in a file:

```bash
export TF_VAR_clerk_secret_key='sk_test_...'
```

## Day-to-day

| Task | Command |
|---|---|
| Rebuild and restart | `tofu apply -replace=terraform_data.compose` |
| Restart without rebuilding | set `build_images = false`, or `-replace` |
| Force a redeploy | change `redeploy_token` in `terraform.tfvars` |
| Show generated secrets | `tofu output -json generated_secrets` |
| Stop and remove the stack | `tofu destroy` |
| Stop and delete the database too | set `purge_data_on_destroy = true`, run `tofu apply` (stores it in state), then `tofu destroy` |

`tofu destroy` keeps `db_data/` unless you opt in to purging it. That directory
is created by the MariaDB container and is usually root-owned, so deleting it
may require `sudo rm -rf db_data`. The `cardsapp-net` network is also kept — it
is declared `external` in `docker-compose.yml` and may be shared with other
stacks.

Code changes do not apply automatically: `git pull` (or edit files), then
`tofu apply -replace=terraform_data.compose`.

## How the variables map to the app

Only two inputs are genuinely secret or external:

- `clerk_secret_key` (required, `sk_...`)
- `clerk_publishable_key` (required, `pk_...`)

Everything else is generated or has a safe default. The module deliberately
omits variables that the code never reads:

- `GMAIL_USER` / `GMAIL_PASS` — no email-sending code remains
- `ADMIN_API_KEY` — not referenced by any view
- `CLERK_PUBLISHABLE_KEY` on the backend — see the warning below

## Gotchas

- **MariaDB only applies `MARIADB_PASSWORD` when `db_data/` is first created.**
  If you lose `terraform.tfstate` and re-apply, the generated password changes
  and the existing database rejects it (`Access denied for user ...`). Three
  ways out, safest first:
  1. **Restore the old state** (e.g. a `terraform.tfstate.backup` or the
     tofu-generated `.env.bak.*` credentials) so the passwords match again.
  2. **Rotate the DB users in place** (keeps all data). Log in with the
     *original* root password baked into the volume, then point the users at
     the current secrets from `.env`:
     ```bash
     docker compose exec -T db sh -c 'mariadb -uroot -p"<OLD_ROOT_PW>" -e "
       ALTER USER \"root\"@\"localhost\" IDENTIFIED BY \"<NEW_ROOT_PW>\";
       ALTER USER \"root\"@\"%\" IDENTIFIED BY \"<NEW_ROOT_PW>\";
       ALTER USER \"flashcard_user\"@\"%\" IDENTIFIED BY \"<NEW_USER_PW>\";
       FLUSH PRIVILEGES;"'
     ```
     Then `tofu apply` again so the backend restarts against the new password.
  3. **Wipe and start clean:** `sudo rm -rf db_data`, which destroys all data.
- **`docker-compose.yml` hardcodes port 8080** (`"8080:80"`). Keep `app_port =
  8080` unless you edit the compose file; the variable only drives the output
  URL and health message.
- **The frontend needs the Clerk key at build time.** Compose reads it from
  `.env` for the build arg. The module also writes a legacy `.env.frontend`
  for backwards compatibility, but Compose no longer reads it.
- **Do not set `CLERK_PUBLISHABLE_KEY` for the backend.** `clerk_auth` compares
  the token's `azp` claim (an origin) against that variable, so enabling it
  rejects every valid token. Leave it unset, which is the current behaviour.
- **LAN access:** set `allowed_hosts = "localhost,127.0.0.1,192.168.x.x"` and
  open `http://192.168.x.x:8080`. Clerk dev instances may also need the origin
  added in the Clerk dashboard.
- **State contains the generated secrets.** Keep `tofu.tfstate` out of git
  (already ignored) and enable the encryption block in `versions.tf` if the
  machine is shared.
- **`/tmp/env/secrets` is required by compose** even when `.env` has the same
  values; the module always creates it.

## Moving to the cloud later

The env rendering and secret generation are provider-agnostic. A cloud module
would add a compute resource (Hetzner/DigitalOcean/AWS), a firewall, and a
cloud-init template that runs the same compose command — or reuse this module's
`local_file` output on the remote host. Keep the compose file as the unit of
deployment so the two targets stay in sync.
