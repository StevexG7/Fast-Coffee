Param(
    [string]$DbFile = "ecommerce.db",
    [switch]$NoSeed,
    [string]$SqliteExe
)

function Resolve-SqlitePath {
    Param([string]$Hint)

    if ($Hint -and (Test-Path $Hint)) { return $Hint }

    $cmd = Get-Command sqlite3 -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }

    $common = @(
        "C:\\sqlite\\sqlite3.exe",
        "C:\\Tools\\sqlite\\sqlite3.exe",
        "$env:ProgramFiles\\sqlite\\sqlite3.exe",
        "$env:ProgramFiles\\SQLite\\sqlite3.exe",
        "$env:ProgramFiles(x86)\\sqlite\\sqlite3.exe"
    )
    foreach ($p in $common) { if (Test-Path $p) { return $p } }
    return $null
}

$sqlitePath = Resolve-SqlitePath -Hint $SqliteExe
if (-not $sqlitePath) {
    Write-Error "No se encontró sqlite3. Instálalo (winget install SQLite.sqlite) o pasa -SqliteExe C:\\ruta\\sqlite3.exe"
    exit 1
}

Write-Host "Usando sqlite3: $sqlitePath" -ForegroundColor DarkGray
Write-Host "Creando base de datos: $DbFile" -ForegroundColor Cyan
& $sqlitePath $DbFile ".read schema.sqlite.sql"

if (-not $NoSeed) {
    Write-Host "Cargando seed de ejemplo" -ForegroundColor Cyan
    & $sqlitePath $DbFile ".read seed.sqlite.sql"
}

Write-Host "Listo. Puedes abrir $DbFile con cualquier visor SQLite o tu backend." -ForegroundColor Green


