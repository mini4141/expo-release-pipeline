provider "azurerm" {
  features {
    resource_group {
      prevent_deletion_if_contains_resources = false
    }
  }
  subscription_id = var.subscription_id
}

locals {
  name   = "expo-release-pipeline"
  suffix = substr(md5("${var.subscription_id}-${local.name}"), 0, 6)
  tags = {
    Project   = local.name
    Ephemeral = "true"
    ManagedBy = "terraform"
    Owner     = "alvieirvansyah"
  }
}

resource "azurerm_resource_group" "rg" {
  name     = "rg-${local.name}"
  location = var.location
  tags     = local.tags
}

resource "azurerm_log_analytics_workspace" "law" {
  name                = "law-erp-${local.suffix}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  sku                 = "PerGB2018"
  retention_in_days   = 30 # PerGB2018 minimum; the workspace is deleted with the group
  daily_quota_gb      = 1
  tags                = local.tags
}

resource "azurerm_container_registry" "acr" {
  name                = "acrerp${local.suffix}"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  sku                 = "Basic"
  admin_enabled       = true
  tags                = local.tags
}

# Update bundles and the updates server state live in Blob Storage.
resource "azurerm_storage_account" "bundles" {
  name                     = "sterp${local.suffix}"
  resource_group_name      = azurerm_resource_group.rg.name
  location                 = azurerm_resource_group.rg.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
  min_tls_version          = "TLS1_2"
  tags                     = local.tags
}

resource "azurerm_storage_container" "bundles" {
  name                  = "bundles"
  storage_account_id    = azurerm_storage_account.bundles.id
  container_access_type = "private"
}

resource "azurerm_container_app_environment" "env" {
  name                       = "cae-erp"
  resource_group_name        = azurerm_resource_group.rg.name
  location                   = azurerm_resource_group.rg.location
  logs_destination           = "log-analytics"
  log_analytics_workspace_id = azurerm_log_analytics_workspace.law.id
  tags                       = local.tags
  lifecycle {
    ignore_changes = [infrastructure_resource_group_name]
  }
}
