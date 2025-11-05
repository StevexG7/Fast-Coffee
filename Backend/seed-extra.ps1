Param(
    [string]$DbPath = "..\Db\ecommerce.db",
    [string]$SqlFile = "extra_seed.sql"
)

if (-not (Get-Command sqlite3 -ErrorAction SilentlyContinue)) {
    Write-Error "sqlite3 no está en PATH. Ábrelo con winget o usa Db/init-db.ps1 con -SqliteExe."
    exit 1
}

if (-not (Test-Path $DbPath)) {
    Write-Error "No se encontró la base: $DbPath. Ejecuta primero Db/init-db.ps1"
    exit 1
}

if (-not (Test-Path $SqlFile)) {
    Write-Error "No se encontró el SQL: $SqlFile"
    exit 1
}

Write-Host "Sembrando datos en $DbPath desde $SqlFile" -ForegroundColor Cyan
sqlite3 $DbPath ".read $SqlFile"
Write-Host "OK" -ForegroundColor Green


