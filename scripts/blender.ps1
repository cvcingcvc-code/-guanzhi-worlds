# Run from the project root. All project caches stay next to this checkout.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$homeDir = Split-Path $root -Parent
$command = $env:GUANZHI_BLENDER
if (!$command) {
    $command = Join-Path $homeDir 'tools/blender-4.5.17-windows-x64/blender.exe'
    if (!(Test-Path -LiteralPath $command)) {
        $command = (Get-Command blender.exe -ErrorAction Stop).Source
    }
}
$env:TEMP = Join-Path $homeDir 'temp'
$env:TMP = $env:TEMP
$env:CUDA_CACHE_PATH = Join-Path $homeDir 'cache/cuda'
$env:OPTIX_CACHE_PATH = Join-Path $homeDir 'cache/optix'
$env:BLENDER_USER_RESOURCES = Join-Path $homeDir 'cache/blender'
$env:BLENDER_USER_CONFIG = Join-Path $homeDir 'cache/config'
$env:BLENDER_USER_SCRIPTS = Join-Path $homeDir 'cache/scripts'
$env:BLENDER_USER_EXTENSIONS = Join-Path $homeDir 'cache/extensions'
$env:PYTHONDONTWRITEBYTECODE = '1'
foreach ($folder in @($env:TEMP,$env:CUDA_CACHE_PATH,$env:OPTIX_CACHE_PATH,$env:BLENDER_USER_CONFIG)) {
    [IO.Directory]::CreateDirectory($folder) | Out-Null
}
Push-Location -LiteralPath $root
try {
    & $command -b -t 6 --factory-startup --python-exit-code 1 @args
    if ($LASTEXITCODE -ne 0) { throw "Blender exited with $LASTEXITCODE" }
} finally {
    Pop-Location
}
