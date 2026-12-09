variable "clerk_secret_key" {
  description = "Clerk backend secret key (sk_...). Required: the backend uses it to fetch users from Clerk."
  type        = string
  sensitive   = true

  validation {
    condition     = startswith(var.clerk_secret_key, "sk_")
    error_message = "clerk_secret_key must be a Clerk secret key that starts with sk_."
  }
}

variable "clerk_publishable_key" {
  description = "Clerk publishable key (pk_...). Baked into the frontend at build time."
  type        = string

  validation {
    condition     = startswith(var.clerk_publishable_key, "pk_")
    error_message = "clerk_publishable_key must start with pk_, otherwise the frontend disables Clerk entirely."
  }
}

variable "clerk_issuer" {
  description = "Clerk issuer URL used to verify Clerk JWTs (must match the instance that issued the key)."
  type        = string
  default     = "https://dear-boar-32.clerk.accounts.dev"
}

variable "allowed_hosts" {
  description = "Comma-separated Django ALLOWED_HOSTS. Add your LAN IP/hostname when testing from another device."
  type        = string
  default     = "localhost,127.0.0.1"
}

variable "app_port" {
  description = "Host port the frontend is published on. Must match docker-compose.yml, which hardcodes 8080."
  type        = number
  default     = 8080

  validation {
    condition     = var.app_port > 0 && var.app_port < 65536
    error_message = "app_port must be a valid TCP port."
  }
}

variable "manage_repo_env_files" {
  description = "Write generated .env into the repo root (docker-compose.yml requires it) and a legacy .env.frontend. Existing files are backed up first."
  type        = bool
  default     = true
}

variable "build_images" {
  description = "Pass --build to docker compose up. Set false to start cached images only."
  type        = bool
  default     = true
}

variable "redeploy_token" {
  description = "Change this value (e.g. to a timestamp) to force docker compose up on the next apply."
  type        = string
  default     = ""
}

variable "purge_data_on_destroy" {
  description = "Also delete db_data/ on destroy. MariaDB data is a root-owned bind mount, so this may need sudo."
  type        = bool
  default     = false
}

variable "state_encryption_passphrase" {
  description = "Passphrase for optional OpenTofu state encryption. Only used when the encryption block in versions.tf is enabled."
  type        = string
  sensitive   = true
  default     = ""
}
