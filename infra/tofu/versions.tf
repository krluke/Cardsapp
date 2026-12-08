terraform {
  required_version = ">= 1.7.0"

  required_providers {
    local = {
      source  = "hashicorp/local"
      version = "~> 2.5"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # Generated database and JWT secrets end up in state. OpenTofu >= 1.7 can
  # encrypt state at rest. Uncomment this block and set
  # TF_VAR_state_encryption_passphrase to enable it.
  #
  # encryption {
  #   key_provider "pbkdf2" "passphrase" {
  #     passphrase = var.state_encryption_passphrase
  #   }
  #
  #   method "aes_gcm" "default" {
  #     keys = key_provider.pbkdf2.passphrase
  #   }
  #
  #   state {
  #     method = method.aes_gcm.default
  #   }
  #   plan {
  #     method = method.aes_gcm.default
  #   }
  # }
}
