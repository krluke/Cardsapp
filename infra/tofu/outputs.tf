output "app_url" {
  description = "URL of the locally hosted test instance."
  value       = local.app_url
}

output "generated_secrets" {
  description = "Secrets generated for MariaDB and the Django/JWT layer. Read with: tofu output -json generated_secrets"
  value = {
    mariadb_root_password = random_password.db_root.result
    mariadb_password      = random_password.db_user.result
    django_secret_key     = random_password.django.result
    jwt_secret_key        = random_password.jwt.result
  }
  sensitive = true
}

output "env_files" {
  description = "Where the rendered configuration lives."
  value = {
    repo_env          = var.manage_repo_env_files ? "${local.repo_root}/.env" : "(not managed)"
    repo_env_frontend = var.manage_repo_env_files ? "${local.repo_root}/.env.frontend" : "(not managed)"
    compose_secrets   = "/tmp/env/secrets"
    generated_copy    = local.generated_dir
  }
}
