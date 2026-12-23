# Installs the app silently and runs its self-test on this PC.
param([string]$Out)
$ErrorActionPreference = 'Stop'; New-Item -ItemType Directory -Force $Out | Out-Null
$setup = (Get-Item dist\*-windows.exe).FullName; $name = (Get-Content brand.json -Raw | ConvertFrom-Json).name
$p = Start-Process $setup -ArgumentList '/S' -PassThru; if (-not $p.WaitForExit(120000)) { throw 'The installer never finished' }
$exe = Get-ChildItem "$env:LOCALAPPDATA\Programs" -Recurse -Filter "$name.exe" | Select-Object -First 1; if (-not $exe) { throw 'The app was not installed' }; Write-Host "Installed at $($exe.FullName)"
Get-Process -Name $name -ErrorAction SilentlyContinue | Stop-Process -Force
$p = Start-Process $exe.FullName -ArgumentList "--smoke=$Out", '--enable-unsafe-swiftshader' -PassThru; if (-not $p.WaitForExit(150000)) { $p.Kill(); throw 'The self-test never finished' }
Get-Content "$Out\result.json"; if ($p.ExitCode -ne 0) { throw "The self-test failed with code $($p.ExitCode)" }
