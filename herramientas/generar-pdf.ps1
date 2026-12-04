# Harrob-IA · genera descargas/HarrobIA_Guia_despliegue.pdf a partir de index.html
# Uso (desde la raíz del repositorio):  powershell -File herramientas\generar-pdf.ps1
# Requiere Google Chrome o Microsoft Edge (versión 131 o posterior para la numeración de páginas).

$raiz = Split-Path $PSScriptRoot -Parent
$navegadores = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
)
$exe = $navegadores | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $exe) { Write-Error 'No se encuentra Chrome ni Edge.'; exit 1 }

$html = (Resolve-Path (Join-Path $raiz 'index.html')).Path
$pdf = Join-Path $raiz 'descargas\HarrobIA_Guia_despliegue.pdf'
$perfil = Join-Path $env:TEMP 'harrobia-pdf-perfil'

& $exe --headless --disable-gpu --no-pdf-header-footer --generate-pdf-document-outline `
  --run-all-compositor-stages-before-draw --virtual-time-budget=15000 `
  "--user-data-dir=$perfil" "--print-to-pdf=$pdf" ("file:///" + $html.Replace('\', '/')) | Out-Null

if (-not (Test-Path $pdf)) { Write-Error 'No se ha generado el PDF.'; exit 1 }
Write-Host "PDF generado: $pdf ($([math]::Round((Get-Item $pdf).Length / 1KB)) KB)"
