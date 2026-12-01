# run-manual.ps1 - auto screenshots + operation manual (HTML + Markdown), EOS mechanism 5
# Not part of gradlew check (real ports required). Script: docs/manual/flows.mjs ; runner: docs/manual/build-manual.mjs
# Prereq: backend :8080 (.\gradlew.bat bootRun). The ESM frontend (frontend/) is NOT served by Spring Boot,
#         so this script starts docs/manual/serve-frontend.mjs on :5500 for the duration of the run.
# Output: docs/manual/<manual>.html, .md, shots/*.png  (processResources copies them to static/manual -> http://localhost:8080/manual/)
# Usage:
#   .\docs\run-manual.ps1             # headless
#   .\docs\run-manual.ps1 -Headed     # watch the browser
#   .\docs\run-manual.ps1 -Open       # open the HTML manual afterwards
#   .\docs\run-manual.ps1 -InstallDeps
#   .\docs\run-manual.ps1 -FrontendPort 5501
param(
    [string]$BackendUrl = 'http://localhost:8080',
    [int]$FrontendPort = 5500,
    [switch]$Headed,
    [switch]$Open,
    [switch]$InstallDeps
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
Set-Location $projectRoot
$uiSmokeDir = Join-Path $PSScriptRoot 'ui-smoke'
$manualDir = Join-Path $PSScriptRoot 'manual'
$baseUrl = 'http://localhost:{0}' -f $FrontendPort

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js required (node -v).' }

function Test-Up([string]$url) {
    try { return (Invoke-WebRequest -Uri $url -TimeoutSec 5 -UseBasicParsing).StatusCode -eq 200 } catch { return $false }
}

# Backend: SpringBootDemo has no actuator by default, so probe the orders API itself
$ordersApi = '{0}/api/orders' -f $BackendUrl.TrimEnd('/')
if (-not (Test-Up $ordersApi)) {
    throw "not UP: $ordersApi  (run .\gradlew.bat bootRun first)"
}

# puppeteer: docs/ui-smoke/node_modules first, then project-root node_modules (package.json devDependency)
$localPuppeteer = Join-Path $uiSmokeDir 'node_modules\puppeteer'
$rootPuppeteer = Join-Path $projectRoot 'node_modules\puppeteer'
if ($InstallDeps -or -not ((Test-Path $localPuppeteer) -or (Test-Path $rootPuppeteer))) {
    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) { throw 'npm required.' }
    Write-Host 'Installing puppeteer in docs/ui-smoke (one-time)...' -ForegroundColor Yellow
    $prevNodeOpts = $env:NODE_OPTIONS
    if (-not $env:NODE_OPTIONS) { $env:NODE_OPTIONS = '--use-system-ca' }
    Push-Location $uiSmokeDir
    try {
        npm install --no-fund --no-audit
        if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }
    } finally {
        Pop-Location
        if ($null -eq $prevNodeOpts) { Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue } else { $env:NODE_OPTIONS = $prevNodeOpts }
    }
}

# Temporary static server for frontend/ (+ public/docs/glossary.html, + /manual/)
$server = Start-Process -FilePath 'node' -ArgumentList @((Join-Path $manualDir 'serve-frontend.mjs'), "--port=$FrontendPort") `
    -PassThru -WindowStyle Hidden
try {
    $deadline = (Get-Date).AddSeconds(15)
    while (-not (Test-Up ('{0}/docs/glossary.html' -f $baseUrl))) {
        if ((Get-Date) -gt $deadline) { throw "frontend static server did not start on $baseUrl (port busy? try -FrontendPort)" }
        Start-Sleep -Milliseconds 300
    }

    $mode = if ($Headed) { 'headed' } else { 'headless' }
    Write-Host "Operation manual ($mode) -> $baseUrl (backend $BackendUrl)" -ForegroundColor Cyan
    $nodeArgs = @((Join-Path $manualDir 'build-manual.mjs'), "--baseUrl=$baseUrl")
    if ($Headed) { $nodeArgs += '--headed' }
    & node @nodeArgs
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'FAILED - see docs\manual\shots\_fail-*.png' -ForegroundColor Red
        exit $LASTEXITCODE
    }
} finally {
    if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
}

# PowerShell 5 reads BOM-less UTF-8 as ANSI: build the Chinese file name from code points instead of a literal
$manualName = [string]::new([char[]](0x64CD, 0x4F5C, 0x624B, 0x518A)) + '.html'
$html = Join-Path $manualDir $manualName
Write-Host ''
Write-Host "[OK] manual: $html" -ForegroundColor Green
Write-Host '     served at /manual/ after next bootRun (processResources)' -ForegroundColor DarkGray
if ($Open) { Start-Process $html }
