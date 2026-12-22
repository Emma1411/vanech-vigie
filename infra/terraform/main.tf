terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 7.0"
    }
  }
}

variable "project_id" {
  type    = string
  default = "vanech-vigie-2026"
}
variable "region" {
  type    = string
  default = "us-central1"
}

provider "google" {
  project = var.project_id
  region  = var.region
}

locals {
  secrets = {
    "redis-url"     = "VV_REDIS_URL"
    "turnstile"     = "VV_TURNSTILE_SECRET"
    "ip-hash"       = "VV_IP_HASH_SECRET"
    "proxy"         = "VV_PROXY_SECRET"
    "deepseek"      = "VV_DEEPSEEK_API_KEY"
    "smtp-user"     = "VV_SMTP_USER"
    "smtp-password" = "VV_SMTP_PASSWORD"
    "cron"          = "VV_CRON_SECRET"
  }
}

resource "google_project_service" "api" {
  for_each = toset([
    "run.googleapis.com", "artifactregistry.googleapis.com", "secretmanager.googleapis.com",
    "iam.googleapis.com", "iamcredentials.googleapis.com", "sts.googleapis.com",
  ])
  service            = each.value
  disable_on_destroy = false
}

resource "google_artifact_registry_repository" "images" {
  repository_id = "vanech"
  location      = var.region
  format        = "DOCKER"
  depends_on    = [google_project_service.api]
}

resource "google_secret_manager_secret" "all" {
  for_each  = local.secrets
  secret_id = each.key
  replication {
    auto {}
  }
  depends_on = [google_project_service.api]
}

resource "google_service_account" "runtime" {
  account_id = "vigie-runtime"
  depends_on = [google_project_service.api]
}

resource "google_secret_manager_secret_iam_member" "read" {
  for_each  = local.secrets
  secret_id = google_secret_manager_secret.all[each.key].id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.runtime.email}"
}

resource "google_cloud_run_v2_service" "app" {
  name                 = "vigie-production"
  location             = var.region
  deletion_protection  = false
  invoker_iam_disabled = true

  template {
    service_account = google_service_account.runtime.email
    scaling {
      max_instance_count = 2
    }
    containers {
      image = "us-docker.pkg.dev/cloudrun/container/hello"
      ports {
        container_port = 8000
      }
      resources {
        limits   = { cpu = "1", memory = "512Mi" }
        cpu_idle = true
      }
      env {
        name  = "VV_ENVIRONMENT"
        value = "production"
      }
      env {
        name  = "VV_ALLOWED_ORIGIN"
        value = "https://vigie-production.mbengalaemmanuel.workers.dev"
      }
      dynamic "env" {
        for_each = local.secrets
        content {
          name = env.value
          value_source {
            secret_key_ref {
              secret  = google_secret_manager_secret.all[env.key].secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }

  lifecycle {
    ignore_changes = [template[0].containers[0].image, client, client_version]
  }
  depends_on = [google_secret_manager_secret_iam_member.read]
}

output "url" { value = google_cloud_run_v2_service.app.uri }
