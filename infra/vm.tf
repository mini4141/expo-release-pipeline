# One Linux VM runs the self-hosted Supabase stack (Docker Compose). No SSH: the NSG only opens the API gateway
# port; the VM is configured by cloud-init and operated with `az vm run-command`.
resource "random_password" "pg" {
  length  = 24
  special = false
}

resource "tls_private_key" "vm" {
  algorithm = "RSA"
  rsa_bits  = 2048
}

resource "azurerm_virtual_network" "vnet" {
  name                = "vnet-erp"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  address_space       = ["10.60.0.0/16"]
  tags                = local.tags
}

resource "azurerm_subnet" "vm" {
  name                 = "snet-vm"
  resource_group_name  = azurerm_resource_group.rg.name
  virtual_network_name = azurerm_virtual_network.vnet.name
  address_prefixes     = ["10.60.1.0/24"]
}

resource "azurerm_network_security_group" "vm" {
  name                = "nsg-erp-vm"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  tags                = local.tags
  security_rule {
    name                       = "supabase-api"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "8000"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }
}

resource "azurerm_public_ip" "vm" {
  name                = "pip-erp-vm"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  allocation_method   = "Static"
  sku                 = "Standard"
  tags                = local.tags
}

resource "azurerm_network_interface" "vm" {
  name                = "nic-erp-vm"
  resource_group_name = azurerm_resource_group.rg.name
  location            = azurerm_resource_group.rg.location
  tags                = local.tags
  ip_configuration {
    name                          = "ipconfig"
    subnet_id                     = azurerm_subnet.vm.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.vm.id
  }
}

resource "azurerm_network_interface_security_group_association" "vm" {
  network_interface_id      = azurerm_network_interface.vm.id
  network_security_group_id = azurerm_network_security_group.vm.id
}

locals {
  supabase_env = <<-ENV
    POSTGRES_PASSWORD=${random_password.pg.result}
    JWT_SECRET=${var.jwt_secret}
    ANON_KEY=${var.anon_key}
    SERVICE_KEY=${var.service_key}
    API_EXTERNAL_URL=http://${azurerm_public_ip.vm.ip_address}:8000
  ENV
  cloud_init = templatefile("${path.module}/cloud-init.yaml.tftpl", {
    compose = base64encode(file("${path.module}/supabase/docker-compose.yml"))
    kong    = base64encode(file("${path.module}/supabase/kong.yml"))
    roles   = base64encode(file("${path.module}/supabase/roles.sql"))
    env     = base64encode(local.supabase_env)
  })
}

resource "azurerm_linux_virtual_machine" "supabase" {
  name                  = "vm-erp-supabase"
  resource_group_name   = azurerm_resource_group.rg.name
  location              = azurerm_resource_group.rg.location
  size                  = var.vm_size
  admin_username        = "azureuser"
  network_interface_ids = [azurerm_network_interface.vm.id]
  custom_data           = base64encode(local.cloud_init)
  tags                  = local.tags

  disable_password_authentication = true
  admin_ssh_key {
    username   = "azureuser"
    public_key = tls_private_key.vm.public_key_openssh
  }
  os_disk {
    caching              = "ReadWrite"
    storage_account_type = "Standard_LRS"
    disk_size_gb         = 64
  }
  source_image_reference {
    publisher = "Canonical"
    offer     = "ubuntu-24_04-lts"
    sku       = "server"
    version   = "latest"
  }
}
