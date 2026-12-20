output "acr_name" { value = azurerm_container_registry.acr.name }
output "acr_login_server" { value = azurerm_container_registry.acr.login_server }
output "storage_account" { value = azurerm_storage_account.bundles.name }
output "supabase_url" { value = local.supabase }
output "vm_name" { value = azurerm_linux_virtual_machine.supabase.name }
output "law_customer_id" { value = azurerm_log_analytics_workspace.law.workspace_id }
output "updates_url" {
  value = var.deploy_apps ? "https://${azurerm_container_app.updates[0].ingress[0].fqdn}" : ""
}
output "dashboard_url" {
  value = var.deploy_apps ? "https://${azurerm_container_app.dashboard[0].ingress[0].fqdn}" : ""
}
