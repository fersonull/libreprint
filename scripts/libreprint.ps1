# libreprint: the shop computer's command. Run "libreprint help" for the list.
# Windows PowerShell 5.1 runs this, so keep it ASCII and free of newer syntax.

$Command = "$($args[0])".ToLower()
$Option = "$($args[1])".ToLower()

$ErrorActionPreference = "Continue"
$ProgressPreference = "SilentlyContinue"
$AppDir = Split-Path $PSScriptRoot -Parent
$LpHome = if ($env:LIBREPRINT_HOME) { $env:LIBREPRINT_HOME } else { Join-Path $env:LOCALAPPDATA "libreprint" }
$ConfigFile = Join-Path $LpHome "config.json"
$EnvFile = Join-Path $AppDir ".env.local"
$SiteUrl = "https://libreprint.vercel.app"

function Say($text, $color = "Gray") { Write-Host "  $text" -ForegroundColor $color }
function Good($text) { Say "[ OK ]  $text" Green }
function Note($text) { Say "[ !! ]  $text" Yellow }
function Bad($text) { Say "[FAIL]  $text" Red }
function Title($text) { Write-Host ""; Say $text White; Write-Host "" }
function Ask($question, $default = "") {
  $hint = if ($default) { " [$default]" } else { "" }
  $answer = "$(Read-Host "  $question$hint")".Trim()
  if ($answer) { $answer } else { $default }
}
function Confirm-Yes($question, $default = $true) {
  $hint = if ($default) { "Y/n" } else { "y/N" }
  $answer = "$(Read-Host "  $question ($hint)")".Trim().ToLower()
  if (-not $answer) { return $default }
  return $answer.StartsWith("y")
}
function Read-Secret($question) {
  $secure = Read-Host "  $question" -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}

# --- Settings ----------------------------------------------------------------
function Get-Config {
  $config = @{}
  if (Test-Path $ConfigFile) {
    try {
      (ConvertFrom-Json (Get-Content $ConfigFile -Raw -Encoding UTF8)).PSObject.Properties | ForEach-Object { $config[$_.Name] = $_.Value }
    } catch { Note "The settings file is damaged and was ignored: $ConfigFile" }
  }
  return $config
}
function Save-Config($changes) {
  $config = Get-Config
  foreach ($key in $changes.Keys) { $config[$key] = $changes[$key] }
  New-Item -ItemType Directory -Force $LpHome | Out-Null
  [IO.File]::WriteAllText($ConfigFile, (ConvertTo-Json $config))
}
function Get-Port {
  if ($env:LIBREPRINT_PORT) { return [int]$env:LIBREPRINT_PORT }
  $saved = (Get-Config).port
  if ($saved) { return [int]$saved }
  return 1729
}
function Get-ZrokName {
  $name = (Get-Config).zrokName
  if ($name) { return $name }
  if ($env:LIBREPRINT_ZROK_NAME) { return $env:LIBREPRINT_ZROK_NAME }
  return "libreprint"
}
function Get-EnvValue($key) {
  if (-not (Test-Path $EnvFile)) { return $null }
  foreach ($line in Get-Content $EnvFile) {
    if ($line -match "^\s*$key\s*=(.*)$") { return $Matches[1].Trim().Trim('"') }
  }
  return $null
}
# Rewrites one line of .env.local and leaves every other line as it was.
function Set-EnvValue($key, $value) {
  $lines = @()
  if (Test-Path $EnvFile) { $lines = @(Get-Content $EnvFile | Where-Object { $_ -notmatch "^\s*$key\s*=" }) }
  $lines += "$key=$value"
  [IO.File]::WriteAllText($EnvFile, (($lines -join "`r`n") + "`r`n"))
}

# --- Checks ------------------------------------------------------------------
function Get-PasswordProblem($password) {
  if ($password.Length -lt 10) { return "Use at least 10 characters." }
  # The settings file would read these differently from what was typed.
  if ($password -match '[\s"''#$\\`]') { return 'Do not use spaces, quotes, #, $, \ or the backtick.' }
  if (@("password123", "1234567890", "libreprint123") -contains $password) { return "That one is too easy to guess." }
  return $null
}
function Get-NameProblem($name) {
  if ($name -cnotmatch '^[a-z0-9][a-z0-9-]{2,30}[a-z0-9]$') { return "Use 4 to 32 small letters, numbers or dashes, not starting or ending with a dash." }
  return $null
}
function Find-Tool($name) { (Get-Command $name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source }
function Find-Zrok {
  if ($env:LIBREPRINT_ZROK -eq "none") { return $null }
  foreach ($path in @($env:LIBREPRINT_ZROK, (Get-Config).zrok, (Find-Tool "zrok2"), (Join-Path $LpHome "zrok\zrok2.exe"), "C:\zrok2\zrok2.exe")) {
    if ($path -and (Test-Path $path)) { return $path }
  }
  return $null
}
function Get-Version($tool, $arguments) {
  $text = (& $tool @arguments 2>$null | Out-String)
  if ($text -match "(\d+)\.(\d+)\.(\d+)") { return [version]$Matches[0] }
  return $null
}
# One entry per program the shop needs: its path, or what is wrong with it.
function Get-Requirements {
  $list = @(
    @{ name = "Git"; path = (Find-Tool "git"); args = @("--version"); min = [version]"2.30.0" },
    @{ name = "Node.js"; path = (Find-Tool "node"); args = @("--version"); min = [version]"22.13.0" },
    @{ name = "Bun"; path = (Find-Tool "bun"); args = @("--version"); min = [version]"1.4.0" },
    @{ name = "zrok"; path = (Find-Zrok); args = @("version"); min = [version]"2.0.0" }
  )
  foreach ($item in $list) {
    $item.problem = $null
    if (-not $item.path) { $item.problem = "not installed" }
    else {
      $item.version = Get-Version $item.path $item.args
      if (-not $item.version) { $item.problem = "does not run" }
      elseif ($item.version -lt $item.min) { $item.problem = "version $($item.version) is too old, needs $($item.min) or newer" }
    }
    $item
  }
}
function Get-PortOwner($port) {
  $listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($listener) { return Get-Process -Id $listener.OwningProcess -ErrorAction SilentlyContinue }
  return $null
}
function Test-Libreprint($url, $headers = @{}) {
  try {
    $res = Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 8 -Headers $headers
    return ($res.StatusCode -eq 200 -and $res.Content -match "libreprint")
  } catch { return $false }
}
function Get-SiteUrl {
  $origin = Get-EnvValue "SITE_ORIGIN"
  if (-not $origin) { $origin = $SiteUrl }
  return $origin.TrimEnd("/")
}
# This name on the customer site: "listed", "hidden" or "no", or $null if the site can't be asked. The
# list that came with the app is no answer, because it still names shops deleted since.
function Get-Listing($name) {
  try {
    # The query skips the cached copy, which can be a minute behind a change.
    $data = (Invoke-WebRequest "$(Get-SiteUrl)/api/shops?fresh=$([DateTime]::UtcNow.Ticks)" -UseBasicParsing -TimeoutSec 8).Content | ConvertFrom-Json
  } catch { return $null }
  if ($null -eq $data.shops) { return $null }
  $shop = @($data.shops) | Where-Object { $_.url -eq "https://$name.shares.zrok.io" } | Select-Object -First 1
  if (-not $shop) { return "no" }
  if ($shop.hidden) { return "hidden" }
  return "listed"
}
function Test-Listed($name) {
  $listing = Get-Listing $name
  if ($null -eq $listing) { return $null }
  return $listing -ne "no"
}

# --- Running processes -------------------------------------------------------
# Only windows and links that this command (or scripts\start.ps1) started for this port.
function Get-ShopProcesses($port) {
  $title = if ($port -eq 3000) { "title libreprint (server|link)( :3000)?\s*&&" } else { "title libreprint (server|link) :$port\b" }
  Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object {
    ($_.Name -eq "cmd.exe" -and $_.CommandLine -match $title) -or
    ($_.Name -like "zrok*" -and $_.CommandLine -match "share public" -and $_.CommandLine -match "localhost:$port\b")
  }
}
function Stop-Shop {
  $port = Get-Port
  $found = @(Get-ShopProcesses $port)
  foreach ($p in $found) { & taskkill /PID $p.ProcessId /T /F 2>$null | Out-Null }
  Start-Sleep -Seconds 1
  # A server left behind after its window was closed still holds the port.
  $owner = Get-PortOwner $port
  if ($owner -and $owner.ProcessName -match "^(node|bun|next)" -and (Test-Libreprint "http://127.0.0.1:$port/upload")) {
    & taskkill /PID $owner.Id /T /F 2>$null | Out-Null
    $found += $owner
  }
  if ($found.Count) { Good "libreprint stopped." } else { Say "libreprint was not running." }
}

function Install-Parts {
  Push-Location $AppDir
  try { & (Find-Tool "bun") install --frozen-lockfile | Out-Host } finally { Pop-Location }
  return $LASTEXITCODE -eq 0
}
function Start-Shop {
  Title "Starting libreprint"
  $broken = @(Get-Requirements | Where-Object { $_.problem -and ($_.name -ne "zrok" -or $env:LIBREPRINT_ZROK -ne "none") })
  if ($broken.Count) {
    foreach ($b in $broken) { Bad "$($b.name): $($b.problem)" }
    Say "Run the installer again, or: libreprint doctor"
    return
  }
  if (-not (Get-EnvValue "STAFF_PASSWORD")) { Bad "No staff password yet. Run: libreprint password"; return }
  $port = Get-Port
  $owner = Get-PortOwner $port
  if ($owner -and -not (Test-Libreprint "http://127.0.0.1:$port/upload")) {
    Bad "Another program ($($owner.ProcessName)) is using port $port. Close it, or run: libreprint setup"
    return
  }
  if (-not (Test-Path (Join-Path $AppDir "node_modules"))) {
    Say "Downloading the app's parts (first time only)..." Yellow
    if (-not (Install-Parts)) { Bad "That failed. Check the internet connection and try again."; return }
  }
  $env:LIBREPRINT_DIR = $AppDir
  $env:LIBREPRINT_PORT = "$port"
  $env:LIBREPRINT_ZROK_NAME = Get-ZrokName
  $env:LIBREPRINT_SHOP_NAME = (Get-Config).shopName
  $zrok = Find-Zrok
  if ($zrok) { $env:LIBREPRINT_ZROK = $zrok }
  & (Join-Path $PSScriptRoot "start.ps1")
}

function Show-Listing($listing) {
  if ($listing -eq "listed") { Good "Listed on the customer site" }
  elseif ($listing -eq "hidden") { Note "Hidden on the customer site, so customers don't see it in the list. Ask the site manager to show it." }
  elseif ($listing -eq "no") { Note "Not listed on the customer site. To ask for it: libreprint shop" }
  else { Note "Could not check whether the shop is listed. Check the internet connection." }
}
function Show-Status {
  Title "libreprint status"
  $port = Get-Port
  $name = Get-ZrokName
  if (Test-Libreprint "http://127.0.0.1:$port/upload") { Good "Shop app is running: http://localhost:$port/staff/dashboard" }
  else { Bad "Shop app is not running. Run: libreprint start" }
  if (Test-Libreprint "https://$name.shares.zrok.io/upload" @{ skip_zrok_interstitial = "1" }) { Good "Customers can reach it: https://$name.shares.zrok.io" }
  else { Bad "Customers cannot reach it at https://$name.shares.zrok.io" }
  Show-Listing (Get-Listing $name)
}

function Add-Fault($text, $fix) { Bad $text; Say "        Fix: $fix"; $script:problems++ }
function Invoke-Doctor {
  Title "Checking this shop computer"
  $script:problems = 0

  foreach ($item in Get-Requirements) {
    if ($item.problem) { Add-Fault "$($item.name): $($item.problem)" "run the installer again" } else { Good "$($item.name) $($item.version)" }
  }
  $drive = Get-PSDrive -Name ($AppDir.Substring(0, 1)) -ErrorAction SilentlyContinue
  if ($drive -and $drive.Free -lt 2GB) { Add-Fault "Less than 2 GB free on drive $($drive.Name):" "delete files you no longer need" } else { Good "Enough disk space" }
  if (Test-Path (Join-Path $AppDir "node_modules")) { Good "App parts downloaded" } else { Add-Fault "App parts are missing" "libreprint start" }
  if (Get-EnvValue "STAFF_PASSWORD") { Good "Staff password is set" } else { Add-Fault "No staff password" "libreprint password" }
  $origin = Get-EnvValue "SITE_ORIGIN"
  if ($origin) { Good "Customer site allowed: $origin" } else { Add-Fault "The customer site is not allowed to reach this shop" "libreprint setup" }
  if (Test-Path (Join-Path $HOME ".zrok2\environment.json")) { Good "zrok is signed in" } else { Add-Fault "zrok is not signed in" "libreprint setup" }

  $port = Get-Port
  $name = Get-ZrokName
  $owner = Get-PortOwner $port
  $local = Test-Libreprint "http://127.0.0.1:$port/upload"
  if ($local) { Good "Shop app answers on port $port" }
  elseif ($owner) { Add-Fault "Another program ($($owner.ProcessName)) is using port $port" "close it, or run: libreprint setup" }
  else { Add-Fault "Shop app is not running" "libreprint start" }

  if (@(Get-ShopProcesses $port | Where-Object { $_.Name -like "zrok*" }).Count) { Good "Public link is running" }
  else { Add-Fault "Public link is not running" "libreprint restart" }
  if (Test-Libreprint "https://$name.shares.zrok.io/upload" @{ skip_zrok_interstitial = "1" }) { Good "Reachable from the internet: https://$name.shares.zrok.io" }
  elseif ($local) { Add-Fault "The internet cannot reach https://$name.shares.zrok.io" "check the internet connection, then: libreprint restart" }
  else { Add-Fault "The internet cannot reach the shop" "start the shop first" }

  if ($local -and $origin) {
    $allowed = $null
    try { $allowed = (Invoke-WebRequest "http://127.0.0.1:$port/api/queue" -UseBasicParsing -TimeoutSec 8).Headers["Access-Control-Allow-Origin"] } catch {}
    if ($allowed -eq $origin.TrimEnd("/")) { Good "The app accepts the customer site" }
    else { Add-Fault "The running app was built without the customer site address" "libreprint restart" }
  }
  $listing = Get-Listing $name
  if ($listing -eq "no") { Add-Fault "Not in the customer site's shop list yet" "run 'libreprint shop' to ask for it to be listed" }
  else { Show-Listing $listing }

  Write-Host ""
  if ($script:problems) { Say "$($script:problems) thing(s) to fix. If stuck, send a photo of this screen for help." Yellow }
  else { Say "Everything looks good." Green }
}

function Show-Logs {
  foreach ($file in @("server.log", "link.log")) {
    Title $file
    $path = Join-Path $AppDir "logs\$file"
    if (Test-Path $path) { Get-Content $path -Tail 30 -Encoding UTF8 } else { Say "Nothing recorded yet." }
  }
}

function Update-Shop {
  Title "Updating libreprint"
  $git = Find-Tool "git"
  if (-not $git) { Bad "Git is not installed. Run the installer again."; return }
  $changed = (& $git -C $AppDir status --porcelain | Out-String).Trim()
  if ($changed) { Bad "Files in $AppDir were edited by hand, so updating could overwrite them:"; Say $changed; return }
  $branch = (& $git -C $AppDir rev-parse --abbrev-ref HEAD | Out-String).Trim()
  if ($branch -ne "main") { Bad "This copy is on '$branch', not 'main', so it was left alone."; return }
  $before = & $git -C $AppDir rev-parse HEAD
  & $git -C $AppDir pull --ff-only --quiet
  if ($LASTEXITCODE -ne 0) { Bad "Could not download the update. Check the internet connection."; return }
  if ($before -eq (& $git -C $AppDir rev-parse HEAD)) { Good "Already up to date."; return }
  Stop-Shop
  if (-not (Install-Parts)) { Bad "The update downloaded, but its parts did not. Connect to the internet and run: libreprint restart"; return }
  Good "Updated."
  Start-Shop
}

function Set-Password {
  Title "Staff password"
  Say "Staff type this to open the dashboard. At least 10 characters, no spaces."
  while ($true) {
    $first = Read-Secret "New password"
    $problem = Get-PasswordProblem $first
    if ($problem) { Bad $problem; continue }
    if ($first -cne (Read-Secret "Type it again")) { Bad "They do not match."; continue }
    Set-EnvValue "STAFF_PASSWORD" $first
    Good "Password saved."
    return
  }
}

# The names reserved on this computer's zrok account.
function Get-ZrokNames {
  try {
    $parsed = ConvertFrom-Json ((& (Find-Zrok) list names --json 2>$null) -join "`n")
    foreach ($n in $parsed) { if ($n.reserved) { $n } }
  } catch {}
}
function Set-LinkName {
  Title "Public link name"
  $zrok = Find-Zrok
  if (-not $zrok) { Bad "zrok is not installed. Run the installer again."; return $false }
  $current = (Get-Config).zrokName
  if (-not $current) { $current = $env:LIBREPRINT_ZROK_NAME }
  Say "Customers reach the shop at https://<name>.shares.zrok.io. Pick a name for this shop."
  while ($true) {
    $name = "$(Ask "Name (small letters and numbers)" $current)".ToLower()
    $problem = Get-NameProblem $name
    if ($problem) { Bad $problem; continue }
    $mine = Get-ZrokNames | Where-Object { $_.name -eq $name } | Select-Object -First 1
    if ($mine) {
      $sharingHere = @(Get-ShopProcesses (Get-Port) | Where-Object { $_.CommandLine -match "public:$name\b" }).Count
      if ($mine.shareToken -and -not $sharingHere) {
        Note "'$name' is being shared right now by another window or computer."
        if (-not (Confirm-Yes "Use it anyway? Only if the other one is being replaced" $false)) { continue }
      }
    } else {
      if (Test-Listed $name) { Bad "'$name' already belongs to another shop on the customer site."; continue }
      & $zrok create name $name | Out-Host
      if ($LASTEXITCODE -ne 0) {
        Bad "Could not reserve '$name'. It may be taken; try another."
        if (-not (Confirm-Yes "Try another name?")) { return $false }
        continue
      }
    }
    Save-Config @{ zrokName = $name }
    Good "This shop's link: https://$name.shares.zrok.io"
    return $true
  }
}

function Show-ShopEntry {
  $config = Get-Config
  $name = Get-ZrokName
  if (Test-Listed $name) { Good "This shop is already on the customer site."; return }
  $shopName = $config.shopName
  if (-not $shopName) { $shopName = Ask "Shop name" "libreprint" }
  $area = "$($config.area)"
  $address = "https://$name.shares.zrok.io"
  if (Confirm-Yes "Ask for this shop to be listed on the customer site?") {
    $body = @{ name = $shopName; area = $area; url = $address } | ConvertTo-Json -Compress
    try {
      # As bytes: Windows PowerShell would otherwise garble letters like n-tilde.
      $answer = Invoke-RestMethod "$(Get-SiteUrl)/api/requests" -Method Post -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes($body)) -TimeoutSec 15
      if ($answer.status -eq "listed") { Good "This shop is already on the customer site." }
      else { Good "Request sent. The shop appears once the site manager approves it." }
      return
    } catch { Bad "Could not send the request: $($_.Exception.Message)" }
  }
  $entry = @(
    "Shop name: $shopName",
    "Town or area: $area",
    "Address: $address"
  ) -join "`r`n"
  Title "Send this to the site manager (it is copied too; just paste):"
  Write-Host $entry
  try { Set-Clipboard -Value $entry } catch {}
  Write-Host ""
  Say "Once they add it, customers see your shop within a minute."
}

function Request-Removal {
  Title "Remove this shop from the customer site"
  $name = Get-ZrokName
  if (-not (Confirm-Yes "Ask for this shop to be removed from the customer site?" $false)) { return }
  $body = @{ remove = $true; url = "https://$name.shares.zrok.io" } | ConvertTo-Json -Compress
  try {
    $answer = Invoke-RestMethod "$(Get-SiteUrl)/api/requests" -Method Post -ContentType "application/json" -Body $body -TimeoutSec 15
  } catch {
    Bad "Could not send the request: $($_.Exception.Message)"
    return
  }
  if ($answer.status -eq "not-listed") { Good "This shop is not on the customer site."; return }
  Good "Request sent. The shop stays listed until the site manager approves it."
  Say "Nothing on this computer changes, and your shop keeps running."
}

# --- Shortcuts and the global command ----------------------------------------
function Install-Command {
  $bin = Join-Path $LpHome "bin"
  New-Item -ItemType Directory -Force $bin | Out-Null
  $script = Join-Path $PSScriptRoot "libreprint.ps1"
  # Written with the variable so a user name with accents survives the batch file.
  $shown = $script.Replace($env:USERPROFILE, "%USERPROFILE%")
  [IO.File]::WriteAllText((Join-Path $bin "libreprint.cmd"), "@echo off`r`npowershell -NoProfile -ExecutionPolicy Bypass -File `"$shown`" %*$ShimEnd`r`n")
  Copy-Item (Get-ShimPath) (Get-AliasPath) -Force
  $other = Get-Command libreprint -ErrorAction SilentlyContinue | Where-Object { $_.Source -and -not $_.Source.StartsWith($bin) } | Select-Object -First 1
  if ($other) { Note "Another 'libreprint' command exists at $($other.Source). Remove it to avoid confusion." }
  $path = "$([Environment]::GetEnvironmentVariable("Path", "User"))"
  if (($path -split ";") -notcontains $bin) {
    [Environment]::SetEnvironmentVariable("Path", (@($path.TrimEnd(";"), $bin) -join ";").TrimStart(";"), "User")
    $env:Path = "$env:Path;$bin"
  }
  Good "The 'libreprint' command (or 'lbp' for short) works in any new PowerShell or Command Prompt window."
}
function New-Shortcut($path, $target, $arguments, $windowStyle = 1) {
  $link = (New-Object -ComObject WScript.Shell).CreateShortcut($path)
  $link.TargetPath = $target
  $link.Arguments = $arguments
  $link.WindowStyle = $windowStyle
  $link.Save()
}
# After the command's line in the .cmd files. cmd goes back to the file for the next line, and uninstall
# has deleted it by then; "(goto)" drops out without reading, and only in that case.
$ShimEnd = ' & if not exist "%~f0" (goto) 2>nul'
function Get-ShimPath { Join-Path $LpHome "bin\libreprint.cmd" }
# "lbp" is the same command, typed short. Not "lp": PowerShell already uses that for the printer.
function Get-AliasPath { Join-Path $LpHome "bin\lbp.cmd" }
# Brings the commands of shops installed earlier up to date: the line ending above, and the short name.
# Safe while one is running: cmd carries on at the added part, which does nothing while the file exists.
function Update-Shims {
  if (-not (Test-Path (Get-ShimPath))) { return }
  foreach ($shim in @((Get-ShimPath), (Get-AliasPath))) {
    if (-not (Test-Path $shim)) { continue }
    $text = [IO.File]::ReadAllText($shim)
    if ($text.EndsWith("%*`r`n")) { [IO.File]::WriteAllText($shim, $text.Substring(0, $text.Length - 2) + "$ShimEnd`r`n") }
  }
  # Copied from the long one, so both always run the same script.
  if (-not (Test-Path (Get-AliasPath))) { Copy-Item (Get-ShimPath) (Get-AliasPath) }
}
function Get-StartupLink { Join-Path ([Environment]::GetFolderPath("Startup")) "libreprint.lnk" }
function Get-DesktopLink { Join-Path ([Environment]::GetFolderPath("Desktop")) "libreprint.lnk" }
function Set-Autostart($on) {
  $link = Get-StartupLink
  if ($on) {
    if (-not (Test-Path (Get-ShimPath))) { Install-Command }
    New-Shortcut $link (Get-ShimPath) "start" 7  # 7 = minimized
    Good "libreprint will start by itself when you sign in to Windows."
  } else {
    if (Test-Path $link) { Remove-Item $link }
    Good "libreprint will not start by itself."
  }
}
function Uninstall-Shop {
  Title "Remove libreprint's command and shortcuts"
  Say "Your documents, password and app folder are kept: $AppDir"
  Say "This does not take the shop off the customer site. For that, first run: libreprint remove"
  if (-not (Confirm-Yes "Close the shop and remove the command and shortcuts from this computer?" $false)) { return }
  Stop-Shop
  foreach ($link in @((Get-StartupLink), (Get-DesktopLink))) {
    if (Test-Path $link) { Remove-Item $link }
  }
  $bin = Join-Path $LpHome "bin"
  $path = "$([Environment]::GetEnvironmentVariable("Path", "User"))"
  [Environment]::SetEnvironmentVariable("Path", (($path -split ";" | Where-Object { $_ -and $_ -ne $bin }) -join ";"), "User")
  foreach ($shim in @((Get-ShimPath), (Get-AliasPath))) { if (Test-Path $shim) { Remove-Item $shim } }
  Say "To erase documents and order history too, delete the folder $AppDir. That cannot be undone."
  Good "The command and shortcuts are gone from this computer. To get them back: powershell -ExecutionPolicy Bypass -File `"$PSScriptRoot\libreprint.ps1`" setup"
}

# --- First-time setup --------------------------------------------------------
function Invoke-Setup {
  Title "libreprint setup"
  $broken = @(Get-Requirements | Where-Object { $_.problem })
  if ($broken.Count) {
    foreach ($b in $broken) { Bad "$($b.name): $($b.problem)" }
    Say "Run the installer again; it adds what is missing."
    return
  }
  Good "All needed programs are installed."
  Install-Command
  $config = Get-Config

  Title "About this shop"
  while ($true) {
    $shopName = Ask "Shop name customers will see" $config.shopName
    $area = Ask "Town or area" $config.area
    if ($shopName -and "$shopName$area" -notmatch '["\\]') { break }
    Bad "Give a shop name, without quotes or backslashes."
  }
  Save-Config @{ shopName = $shopName; area = "$area"; zrok = (Find-Zrok) }

  if ((Get-EnvValue "STAFF_PASSWORD") -and (Confirm-Yes "A staff password is already set. Keep it?")) { Good "Password kept." }
  else { Set-Password }
  if (-not (Get-EnvValue "SITE_ORIGIN")) { Set-EnvValue "SITE_ORIGIN" $SiteUrl }
  Good "Customer site: $(Get-EnvValue 'SITE_ORIGIN')"

  if (Test-Path (Join-Path $HOME ".zrok2\environment.json")) { Good "zrok is already signed in on this computer." }
  else {
    Title "Sign in to zrok (free; this gives the shop its internet link)"
    Say "1. A web page opens: https://myzrok.io  Make an account, or sign in."
    Say "2. Copy the account token it shows."
    Say "3. Paste it here (right-click pastes; it stays hidden) and press Enter."
    Start-Process "https://myzrok.io"
    while ($true) {
      $token = "$(Read-Secret "Account token")".Trim()
      if ($token -notmatch "^[A-Za-z0-9_-]{6,}$") {
        Bad "That does not look like a token."
      } else {
        & (Find-Zrok) enable $token --headless | Out-Host
        if ($LASTEXITCODE -eq 0) { Good "Signed in."; break }
        Bad "zrok refused it."
      }
      if (-not (Confirm-Yes "Try again?")) { return }
    }
  }
  if (-not (Set-LinkName)) { return }

  # Keep the port this shop already uses; otherwise take the first one nobody else has.
  $port = Get-Port
  while ((Get-PortOwner $port) -and -not (Test-Libreprint "http://127.0.0.1:$port/upload")) {
    Note "Port $port is used by another program ($((Get-PortOwner $port).ProcessName)). Trying the next one."
    $port++
  }
  Save-Config @{ port = $port }

  Title "Finishing"
  New-Shortcut (Get-DesktopLink) (Get-ShimPath) ""
  Good "A 'libreprint' icon is on the desktop."
  Set-Autostart (Confirm-Yes "Start the shop automatically when you sign in to this computer?")
  if (Confirm-Yes "Stop this computer from sleeping while plugged in? A sleeping computer is a closed shop") {
    & powercfg /change standby-timeout-ac 0
    & powercfg /change hibernate-timeout-ac 0
    Good "Sleep is off while plugged in."
  }
  Say "If Windows asks to allow network access, click Allow." Yellow
  Start-Shop
  Show-ShopEntry
}

function Show-Help {
  Title "libreprint commands"
  @(
    "libreprint                 menu (lbp works in place of libreprint)",
    "libreprint start           open the shop",
    "libreprint stop            close the shop",
    "libreprint restart         close and open again (fixes most problems)",
    "libreprint status          is it running, can customers reach it",
    "libreprint doctor          check everything and say how to fix it",
    "libreprint logs            recent messages, for whoever is helping you",
    "libreprint open            open the staff dashboard",
    "libreprint update          get the newest version",
    "libreprint password        change the staff password",
    "libreprint link            change this shop's public link name",
    "libreprint shop            ask to be listed on the customer site",
    "libreprint remove          ask to be taken off the customer site (nothing is uninstalled)",
    "libreprint autostart on    start by itself at sign-in (or: autostart off)",
    "libreprint setup           run first-time setup again",
    "libreprint uninstall       remove the command and shortcuts (keeps documents)"
  ) | ForEach-Object { Say $_ }
}

function Invoke-ShopCommand($name, $option) {
  switch ($name) {
    "start" { Start-Shop }
    "stop" { Stop-Shop }
    "restart" { Stop-Shop; Start-Shop }
    "status" { Show-Status }
    "doctor" { Invoke-Doctor }
    "logs" { Show-Logs }
    "open" { Start-Process "http://localhost:$(Get-Port)/staff/dashboard" }
    "update" { Update-Shop }
    "password" { Set-Password; Say "Run 'libreprint restart' to use it." }
    "link" { if (Set-LinkName) { Say "Run 'libreprint restart', then 'libreprint shop'." } }
    "shop" { Show-ShopEntry }
    "remove" { Request-Removal }
    "autostart" {
      if ($option -eq "on") { Set-Autostart $true }
      elseif ($option -eq "off") { Set-Autostart $false }
      else { Say "Use: libreprint autostart on   or   libreprint autostart off" }
    }
    "setup" { Invoke-Setup }
    "uninstall" { Uninstall-Shop }
    "help" { Show-Help }
    default { Bad "Unknown command '$name'."; Show-Help }
  }
}

# The desktop icon opens this, so nobody has to type commands.
function Show-Menu {
  $items = @(
    @("start", "Open the shop"), @("stop", "Close the shop"), @("restart", "Restart (fixes most problems)"),
    @("open", "Staff dashboard"), @("status", "Is it working?"), @("doctor", "Find and fix problems"),
    @("update", "Get the newest version"), @("password", "Change the staff password"), @("logs", "Messages for a helper")
  )
  while ($true) {
    Title "libreprint"
    for ($i = 0; $i -lt $items.Count; $i++) { Say "$($i + 1)  $($items[$i][1])" }
    Say "0  Leave this menu (the shop stays open)"
    Write-Host ""
    $pick = "$(Read-Host "  Type a number and press Enter")".Trim()
    if ($pick -eq "0") { return }
    $n = 0
    if ([int]::TryParse($pick, [ref]$n) -and $n -ge 1 -and $n -le $items.Count) { Invoke-ShopCommand $items[$n - 1][0] "" }
  }
}

if ($Command -eq "__lib") { return }  # tests load the functions only
Update-Shims
if ($Command) { Invoke-ShopCommand $Command $Option } else { Show-Menu }
