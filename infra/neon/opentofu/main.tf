terraform {
  required_version = ">= 1.6"
  required_providers {
    external = {
      source  = "hashicorp/external"
      version = "~> 2.3"
    }
  }
}

variable "neon_api_key" {
  type      = string
  sensitive = true
  description = "Neon API key (https://console.neon.tech → Account → API keys)"
}

variable "project_name" {
  type    = string
  default = "puravida"
}

variable "region_id" {
  type    = string
  default = "aws-us-east-1"
}

# Crea un proyecto Neon vía la REST API (branches/databases se crean después).
# NEON_API_KEY se pasa vía el entorno del proceso (el provider external no admite
# un bloque "environment"): exportar antes de tofu apply/plan.
data "external" "neon_project" {
  program = ["bash", "${path.module}/create_project.sh"]

  query = {
    name      = var.project_name
    region_id = var.region_id
  }
}

output "neon_project_id" {
  value = data.external.neon_project.result.id
}

output "neon_project_name" {
  value = data.external.neon_project.result.name
}

output "neon_connection_uri_placeholder" {
  description = "Editar tras creación: reemplazar <password> por la del rol."
  value = "postgresql://${lookup(data.external.neon_project.result, "role", "default")}:<password>@${lookup(data.external.neon_project.result, "host", "")}/${lookup(data.external.neon_project.result, "database", "neondb")}?sslmode=require"
}
