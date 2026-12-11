param(
    [ValidateSet("chrome", "opera", "default")]
    [string]$Browser = "chrome"
)

$projectRoot = $PSScriptRoot
$frontendPath = Join-Path $projectRoot "frontend"

Write-Host "Starting Next.js frontend..."
$server = Start-Process -FilePath "npm.cmd" `
    -ArgumentList "run", "dev" `
    -WorkingDirectory $frontendPath `
    -PassThru

for ($attempt = 0; $attempt -lt 30; $attempt++) {
    try {
        $response = Invoke-WebRequest -UseBasicParsing `
            -Uri "http://localhost:3000" `
            -TimeoutSec 2 `
            -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            break
        }
    } catch {
        Start-Sleep -Milliseconds 500
    }
}

$url = "http://localhost:3000"

switch ($Browser) {
    "chrome" {
        $candidates = @(
            "${env:ProgramFiles}\Google\Chrome\Application\chrome.exe",
            "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
            "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
        )
        $browserPath = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    }
    "opera" {
        $candidates = @(
            "$env:LOCALAPPDATA\Programs\Opera\opera.exe",
            "$env:LOCALAPPDATA\Programs\Opera GX\opera.exe",
            "${env:ProgramFiles}\Opera\opera.exe",
            "${env:ProgramFiles}\Opera GX\opera.exe"
        )
        $browserPath = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    }
}

if ($Browser -eq "default" -or -not $browserPath) {
    Start-Process $url
} else {
    Start-Process -FilePath $browserPath -ArgumentList $url
}

Write-Host "App: $url"
