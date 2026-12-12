# libreprint: one-time install for a new shop computer. Paste into PowerShell:
#   iwr -useb https://raw.githubusercontent.com/fersonull/libreprint/main/scripts/install.ps1 | iex
# Safe to run again: it only adds what is missing. Folder: LIBREPRINT_DIR, default %USERPROFILE%\libreprint.

& {
  $ErrorActionPreference = "Continue"
  $ProgressPreference = "SilentlyContinue"
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $repo = "https://github.com/fersonull/libreprint"
  $zrokVersion = "2.0.12"
  $dir = if ($env:LIBREPRINT_DIR) { $env:LIBREPRINT_DIR } else { Join-Path $env:USERPROFILE "libreprint" }
  $lpHome = Join-Path $env:LOCALAPPDATA "libreprint"

  function Say($text, $color = "Gray") { Write-Host "  $text" -ForegroundColor $color }
  function Fail($text) { Write-Host ""; Say $text Red; Say "Setup stopped. Fix that, then run the same line again." }
  function Find-Tool($name) { (Get-Command $name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source }
  function Update-Path { $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User") }

  Write-Host ""
  Say "libreprint installer" White
  Write-Host ""
  if ([Environment]::OSVersion.Version.Build -lt 17763) { return Fail "This needs Windows 10 (version 1809) or newer." }
  if (-not [Environment]::Is64BitOperatingSystem) { return Fail "This needs 64-bit Windows." }
  $drive = Get-PSDrive -Name $env:USERPROFILE.Substring(0, 1)
  if ($drive.Free -lt 3GB) { return Fail "Free at least 3 GB of disk space first." }

  Say "This installs, if missing: Git, Node.js, Bun and zrok, then the libreprint app in"
  Say "$dir"
  Say "Each program has its own license; continuing means you accept them."
  if ("$(Read-Host "  Continue? (y/N)")".Trim().ToLower() -notlike "y*") { return Say "Stopped. Nothing was changed." }

  Update-Path
  foreach ($tool in @(
      @{ cmd = "git"; id = "Git.Git"; name = "Git" },
      @{ cmd = "node"; id = "OpenJS.NodeJS.LTS"; name = "Node.js" },
      @{ cmd = "bun"; id = "Oven-sh.Bun"; name = "Bun" })) {
    if (Find-Tool $tool.cmd) { Say "$($tool.name) is already installed." Green; continue }
    if (-not (Find-Tool "winget")) { return Fail "Windows' installer (winget) is missing. Install 'App Installer' from the Microsoft Store." }
    Say "Installing $($tool.name)... (click Yes if Windows asks)" Yellow
    & winget install --id $tool.id --exact --silent --accept-source-agreements --accept-package-agreements | Out-Host
    Update-Path
    if (-not (Find-Tool $tool.cmd)) { return Fail "$($tool.name) did not install. Restart the computer and try again." }
  }

  $zrok = Find-Tool "zrok2"
  foreach ($path in @((Join-Path $lpHome "zrok\zrok2.exe"), "C:\zrok2\zrok2.exe")) { if (-not $zrok -and (Test-Path $path)) { $zrok = $path } }
  if ($zrok) { Say "zrok is already installed." Green }
  else {
    Say "Installing zrok $zrokVersion..." Yellow
    $file = "zrok_${zrokVersion}_windows_amd64.tar.gz"
    $from = "https://github.com/openziti/zrok/releases/download/v$zrokVersion"
    $temp = Join-Path ([IO.Path]::GetTempPath()) "libreprint-zrok-$PID"
    New-Item -ItemType Directory -Force $temp | Out-Null
    try {
      Invoke-WebRequest "$from/$file" -UseBasicParsing -OutFile (Join-Path $temp $file) -ErrorAction Stop
      Invoke-WebRequest "$from/checksums.sha256.txt" -UseBasicParsing -OutFile (Join-Path $temp "checksums.txt") -ErrorAction Stop
    } catch { return Fail "Could not download zrok. Check the internet connection." }
    $line = Get-Content (Join-Path $temp "checksums.txt") | Where-Object { $_ -match [regex]::Escape($file) } | Select-Object -First 1
    if (-not $line -or (Get-FileHash (Join-Path $temp $file) -Algorithm SHA256).Hash -ne ($line -split "\s+")[0]) {
      return Fail "The zrok download does not match its published fingerprint, so it was not installed."
    }
    $target = Join-Path $lpHome "zrok"
    New-Item -ItemType Directory -Force $target | Out-Null
    # Windows' own tar; a tar from Git would read "C:" as a remote machine.
    & "$env:SystemRoot\System32\tar.exe" -xzf (Join-Path $temp $file) -C $target
    Remove-Item $temp -Recurse -Force
    if (-not (Test-Path (Join-Path $target "zrok2.exe"))) { return Fail "zrok did not unpack." }
  }

  $git = Find-Tool "git"
  if (Test-Path (Join-Path $dir ".git")) {
    $origin = "$(& $git -C $dir remote get-url origin)"
    if ($origin -notmatch "libreprint") { return Fail "$dir holds a different project. Set LIBREPRINT_DIR to an empty folder." }
    Say "The app is already downloaded." Green
    if (-not (& $git -C $dir status --porcelain)) { & $git -C $dir pull --ff-only --quiet }
  } else {
    if ((Test-Path $dir) -and (Get-ChildItem $dir -Force | Select-Object -First 1)) { return Fail "$dir already has files in it. Set LIBREPRINT_DIR to an empty folder." }
    Say "Downloading libreprint..." Yellow
    & $git clone --quiet $repo $dir
    if ($LASTEXITCODE -ne 0) { return Fail "Could not download the app. Check the internet connection." }
  }

  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $dir "scripts\libreprint.ps1") setup
  Update-Path
}
