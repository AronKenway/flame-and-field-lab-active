param(
  [ValidateSet('global', 'cn')]
  [string]$Edition = 'global',
  [switch]$SkipInstall
)

$ErrorActionPreference = 'Stop'
$srcDir = Split-Path -Parent $PSScriptRoot
$buildDir = Join-Path $env:LOCALAPPDATA 'ff-lab-active-build'

Write-Host "[1/3] Mirroring clean source from $srcDir -> $buildDir ..." -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path $buildDir | Out-Null

# Robocopy mirrors source cleanly while preserving local SSD node_modules/dist cache
robocopy $srcDir $buildDir /MIR /XD node_modules dist .git /XF *.log /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -gt 7) {
  throw "Robocopy failed with exit code $LASTEXITCODE"
}

Push-Location $buildDir
try {
  if (-not $SkipInstall -or -not (Test-Path (Join-Path $buildDir 'node_modules'))) {
    Write-Host "[2/3] Installing dependencies on local SSD ..." -ForegroundColor Cyan
    pnpm install --prefer-offline
    if ($LASTEXITCODE -ne 0) { throw "pnpm install failed" }
  } else {
    Write-Host "[2/3] Skipping pnpm install (cached node_modules present)" -ForegroundColor DarkGray
  }

  $env:VITE_SITE_EDITION = $Edition
  Write-Host "[3/3] Running typecheck & Vite production build (edition=$Edition) ..." -ForegroundColor Cyan
  pnpm build
  if ($LASTEXITCODE -ne 0) { throw "pnpm build failed" }

  Write-Host "Build succeeded! Static output ready at: $(Join-Path $buildDir 'dist')" -ForegroundColor Green
} finally {
  Pop-Location
}
