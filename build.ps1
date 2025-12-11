param(
  [switch]$StartPostgres,
  [switch]$SyncDeps,
  [switch]$SeedDemoData,
  [switch]$SkipMigrate
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RepoRoot "backend"
$FrontendDir = Join-Path $RepoRoot "frontend"
$BackendEnvFile = Join-Path $BackendDir ".env"
$BackendEnvExampleFile = Join-Path $BackendDir ".env.example"
$BackendVenvDir = Join-Path $BackendDir ".venv"
$BackendPython = Join-Path $BackendVenvDir "Scripts\python.exe"
$FrontendNodeModules = Join-Path $FrontendDir "node_modules"
$FrontendVite = Join-Path $FrontendNodeModules "vite\bin\vite.js"
$SystemPython = (Get-Command python -ErrorAction Stop).Source
$Npm = (Get-Command npm.cmd -ErrorAction Stop).Source

function Write-Step([string]$Message) {
  Write-Host ""
  Write-Host "==> $Message" -ForegroundColor Cyan
}

function Invoke-ExternalCommand {
  param(
    [Parameter(Mandatory = $true)][string]$FilePath,
    [string[]]$Arguments = @(),
    [string]$WorkingDirectory = $RepoRoot
  )

  Push-Location $WorkingDirectory
  try {
    Write-Host ("   {0} {1}" -f $FilePath, ($Arguments -join " ")) -ForegroundColor DarkGray
    & $FilePath @Arguments
    if ($LASTEXITCODE -ne 0) {
      throw "Command failed with exit code ${LASTEXITCODE}: $FilePath $($Arguments -join ' ')"
    }
  } finally {
    Pop-Location
  }
}

function Test-BackendRuntime {
  if (-not (Test-Path $BackendPython)) {
    return $false
  }

  Push-Location $BackendDir
  try {
    & $BackendPython -c "import django"
    return $LASTEXITCODE -eq 0
  } finally {
    Pop-Location
  }
}

function Ensure-BackendEnv {
  if (Test-Path $BackendEnvFile) {
    return
  }

  if (-not (Test-Path $BackendEnvExampleFile)) {
    throw "backend/.env.example was not found."
  }

  Write-Step "Creating backend/.env from .env.example"
  Copy-Item $BackendEnvExampleFile $BackendEnvFile
}

function Ensure-BackendDeps {
  $needsInstall = $SyncDeps -or -not (Test-BackendRuntime)

  if (-not (Test-Path $BackendPython)) {
    Write-Step "Creating backend virtual environment"
    Invoke-ExternalCommand -FilePath $SystemPython -Arguments @("-m", "venv", $BackendVenvDir) -WorkingDirectory $RepoRoot
    $needsInstall = $true
  }

  if ($needsInstall) {
    Write-Step "Installing backend dependencies"
    Invoke-ExternalCommand -FilePath $BackendPython -Arguments @("-m", "pip", "install", "--upgrade", "pip") -WorkingDirectory $BackendDir
    Invoke-ExternalCommand -FilePath $BackendPython -Arguments @("-m", "pip", "install", "-r", "requirements.txt") -WorkingDirectory $BackendDir
  }
}

function Ensure-FrontendDeps {
  $needsInstall = $SyncDeps -or -not (Test-Path $FrontendNodeModules) -or -not (Test-Path $FrontendVite)

  if ($needsInstall) {
    Write-Step "Installing frontend dependencies"
    Invoke-ExternalCommand -FilePath $Npm -Arguments @("ci", "--no-fund", "--no-audit") -WorkingDirectory $FrontendDir
  }
}

function Start-PostgresIfRequested {
  if (-not $StartPostgres) {
    return
  }

  $docker = (Get-Command docker -ErrorAction Stop).Source
  Write-Step "Starting PostgreSQL via Docker Compose"
  Invoke-ExternalCommand -FilePath $docker -Arguments @("compose", "up", "-d", "postgres") -WorkingDirectory $RepoRoot
}

function Initialize-Backend {
  if ($SkipMigrate) {
    return
  }

  Write-Step "Running Django migrations"
  Invoke-ExternalCommand -FilePath $BackendPython -Arguments @("manage.py", "migrate") -WorkingDirectory $BackendDir

  if ($SeedDemoData) {
    Write-Step "Seeding demo workspace"
    Invoke-ExternalCommand -FilePath $BackendPython -Arguments @("manage.py", "seed_demo_workspace", "--reset") -WorkingDirectory $BackendDir
  }
}

function Build-Frontend {
  Write-Step "Building frontend"
  Invoke-ExternalCommand -FilePath $Npm -Arguments @("run", "build") -WorkingDirectory $FrontendDir
}

Write-Step "Preparing IkuCRM"
Ensure-BackendEnv
Start-PostgresIfRequested
Ensure-BackendDeps
Ensure-FrontendDeps
Initialize-Backend
Build-Frontend

Write-Host ""
Write-Host "Build completed successfully." -ForegroundColor Green
Write-Host "Next steps:" -ForegroundColor Green
Write-Host "  backend: cd backend; .\.venv\Scripts\python.exe manage.py runserver"
Write-Host "  frontend: cd frontend; npm run dev"
