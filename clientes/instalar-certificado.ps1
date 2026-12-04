# Harrob-IA · instala el certificado raíz del servidor en un equipo Windows
# Ejecutar en PowerShell como administrador, con harrobia-raiz.crt en la misma carpeta:
#   powershell -ExecutionPolicy Bypass -File .\instalar-certificado.ps1
# En un dominio es preferible distribuirlo por GPO (ver manual, Fase 9).

$crt = Join-Path $PSScriptRoot 'harrobia-raiz.crt'
if (-not (Test-Path $crt)) { Write-Error "No se encuentra $crt"; exit 1 }

$cert = Import-Certificate -FilePath $crt -CertStoreLocation Cert:\LocalMachine\Root
Write-Host "Certificado instalado: $($cert.Subject)  (huella $($cert.Thumbprint))"
