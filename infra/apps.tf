locals {
  registry = azurerm_container_registry.acr.login_server
  supabase = "http://${azurerm_public_ip.vm.ip_address}:8000"
}

resource "azurerm_container_app" "updates" {
  count                        = var.deploy_apps ? 1 : 0
  name                         = "updates-server"
  resource_group_name          = azurerm_resource_group.rg.name
  container_app_environment_id = azurerm_container_app_environment.env.id
  revision_mode                = "Single"
  tags                         = local.tags
  secret {
    name  = "acr-password"
    value = azurerm_container_registry.acr.admin_password
  }
  secret {
    name  = "storage-conn"
    value = azurerm_storage_account.bundles.primary_connection_string
  }
  secret {
    name  = "admin-token"
    value = var.ota_admin_token
  }
  secret {
    name  = "signing-key"
    value = var.ota_signing_key
  }
  registry {
    server               = local.registry
    username             = azurerm_container_registry.acr.admin_username
    password_secret_name = "acr-password"
  }
  ingress {
    external_enabled = true
    target_port      = 3100
    transport        = "auto"
    traffic_weight {
      latest_revision = true
      percentage      = 100
    }
  }
  template {
    min_replicas = 1
    max_replicas = 1
    container {
      name   = "updates-server"
      image  = "${local.registry}/erp/updates-server:${var.image_tag}"
      cpu    = 0.5
      memory = "1Gi"
      env {
        name  = "UPDATES_STORAGE"
        value = "blob"
      }
      env {
        name        = "AZURE_STORAGE_CONNECTION_STRING"
        secret_name = "storage-conn"
      }
      env {
        name  = "BUNDLE_CONTAINER"
        value = azurerm_storage_container.bundles.name
      }
      env {
        name        = "UPDATES_ADMIN_TOKEN"
        secret_name = "admin-token"
      }
      env {
        name        = "CODE_SIGNING_KEY"
        secret_name = "signing-key"
      }
    }
  }
}

resource "azurerm_container_app" "dashboard" {
  count                        = var.deploy_apps ? 1 : 0
  name                         = "dashboard"
  resource_group_name          = azurerm_resource_group.rg.name
  container_app_environment_id = azurerm_container_app_environment.env.id
  revision_mode                = "Single"
  tags                         = local.tags
  secret {
    name  = "acr-password"
    value = azurerm_container_registry.acr.admin_password
  }
  registry {
    server               = local.registry
    username             = azurerm_container_registry.acr.admin_username
    password_secret_name = "acr-password"
  }
  ingress {
    external_enabled = true
    target_port      = 3200
    transport        = "auto"
    traffic_weight {
      latest_revision = true
      percentage      = 100
    }
  }
  template {
    min_replicas = 1
    max_replicas = 1
    container {
      name   = "dashboard"
      image  = "${local.registry}/erp/dashboard:${var.image_tag}"
      cpu    = 0.5
      memory = "1Gi"
      env {
        name  = "SUPABASE_URL"
        value = local.supabase
      }
      env {
        name  = "SUPABASE_ANON_KEY"
        value = var.anon_key
      }
    }
  }
}
