variable "subscription_id" {
  type        = string
  description = "Subscription from `az account show`, passed by scripts/deploy.sh."
}

variable "location" {
  type    = string
  default = "southeastasia"
}

variable "deploy_apps" {
  type        = bool
  default     = false
  description = "Stage 1 (false) creates the platform; stage 2 (true) adds the container apps once the images are in ACR."
}

variable "image_tag" {
  type    = string
  default = "v1"
}

variable "vm_size" {
  type    = string
  default = "Standard_FX2ms_v2"
}

variable "jwt_secret" {
  type      = string
  sensitive = true
}

variable "anon_key" {
  type      = string
  sensitive = true
}

variable "service_key" {
  type      = string
  sensitive = true
}

variable "ota_admin_token" {
  type      = string
  sensitive = true
}

variable "ota_signing_key" {
  type        = string
  sensitive   = true
  description = "PEM private key used to sign manifests (generated per deploy, never committed)."
}
