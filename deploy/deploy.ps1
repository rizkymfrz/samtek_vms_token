$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2.0

$Here = $PSScriptRoot
$Repo = Split-Path -Parent $Here
$Staging = $env:SAMTEK_ROOT
$Service = 'samtek-vms-new'
$ProxyService = 'samtek-vms-proxy'
if ($Staging) {
  $Staging = [IO.Path]::GetFullPath($Staging)
  $ProgramRoot = Join-Path $Staging 'Program Files'
  $DataRoot = Join-Path $Staging 'ProgramData'
} else {
  $ProgramRoot = $env:ProgramFiles
  $DataRoot = $env:ProgramData
}
$Prefix = Join-Path $ProgramRoot 'Samtek\vms'
$Releases = Join-Path $Prefix 'releases'
$Current = Join-Path $Prefix 'current'
$ServiceDir = Join-Path $Prefix 'service'
$Data = Join-Path $DataRoot 'Samtek\vms'
$EnvFile = Join-Path $Data 'vms.env'
$PublicEnv = Join-Path $Data 'public.env'
$Caddyfile = Join-Path $Data 'Caddyfile'
$Cache = Join-Path $Data 'cache'
$CaddyData = Join-Path $Data 'caddy'
$Logs = Join-Path $Data 'logs'
$Backups = Join-Path $DataRoot 'Samtek\backups\vms'
$ApiEnv = Join-Path $DataRoot 'Samtek\api\.env'
$WinSwUrl = 'https://github.com/winsw/winsw/releases/download/v2.12.0/WinSW.NET461.exe'
$WinSwSha256 = 'b5066b7bbdfba1293e5d15cda3caaea88fbeab35bd5b38c41c913d492aadfc4f'
$CaddyUrl = 'https://github.com/caddyserver/caddy/releases/download/v2.10.2/caddy_2.10.2_windows_amd64.zip'
$CaddySha256 = '9fd1ef9be5d9b05852b66ccc25f96f23d8651bcab20779861a745bdffa273722'
$script:DryRun = $false
$script:Failed = $false

function Stop-Deploy([string]$Message) { throw $Message }
function Write-Note([string]$Message) { Write-Host "deploy.ps1: $Message" }

function Show-Usage {
  Write-Host @"
Usage: powershell -ExecutionPolicy Bypass -File deploy\deploy.ps1 <command> [options]

Commands
  package    build the release package (zip)
  install    install a package on this machine (Administrator)
  upgrade    switch to a new package, verify, roll back on failure (Administrator)
  uninstall  remove the installation (Administrator)
  verify     read-only check of the installation (Administrator)
  account    write the MQTT account of public.env into the installed app again, after it changed (Administrator)

package [--out <dir>] [--version <name>] [--worktree]
  --out       where the zip goes, default dist-package\
  --version   default: git describe (--dirty marks uncommitted changes)
  --worktree  build the working tree (with uncommitted changes) instead of HEAD
  Needs node_modules in the repo (npm install on Windows) and node in PATH; the node.exe that builds is the
  one shipped. Downloads WinSW 2.12.0 and Caddy 2.10.2 once, into dist-package\.cache\, checked against
  pinned SHA-256 sums. The NEXT_PUBLIC_* values are built in as placeholders and written at install time.

install [options]
  --from <folder>         payload\ of an extracted package; default: payload\
  --version <name>        release name; default: VERSION of the package
  --port <n>              port of the Node server, default 7300 (127.0.0.1 only)
  --http-port <n>         port of the proxy, default 80
  --server-name <name>    host name the proxy answers, default _ (every host)
  --public-url <url>      what the browsers use, e.g. https://vms.example.com; default: http://<ip of
                          this machine>[:http-port]. The browser MQTT address is built from it.
  --api-url <url>         the API the server calls; default: the samtek-api of this machine
  --scan-logins <list>    user:password pairs, comma separated (at most 8), the camera scan tries; the
                          browser receives them; default: NEXT_PUBLIC_SCAN_LOGINS of the .env.example
                          inside the package, else none
  --mqtt-ws <host:port>   WebSocket listener of the broker that the proxy forwards /mqtt to; default: the broker and account of samtek-mosquitto's client.env, else none
  --no-proxy              do not install the proxy service (you put a proxy in front yourself)
  --reapply               copy the app of the package again into the active release and write the
                          browser values again (after editing $PublicEnv)
  --rewrite-proxy         write $Caddyfile again with the options of this run (it is written once and
                          kept on later installs and upgrades)
  --no-start              install and register the services without starting them
  --dry-run               print every action, change nothing, Administrator not required

upgrade [--from <folder>] [--version <name>] [--keep N] [--no-verify] [--dry-run]
  Run it from the new package. The browser values are taken again from $PublicEnv.
  --keep N     releases to keep, default 3 (the active and the previous are always kept)
  --no-verify  skip verify and therefore the automatic rollback

uninstall [--purge-config] [--purge-data] [--dry-run]
  (default)       stop and remove both services, remove $Prefix
  --purge-config  also remove vms.env, public.env and Caddyfile
  --purge-data    also remove the Next.js cache, the Caddy data and the logs; asks you to type a phrase
  Backups in $Backups are never removed.

verify
  Read-only check of the release, the config, the services and the network.
"@
}

function Read-Options([object[]]$Items, [hashtable]$Values, [string[]]$Flags) {
  $index = 0
  while ($index -lt $Items.Count) {
    $name = [string]$Items[$index]
    $key = $name -replace '^--', ''
    if ($name -in '-h', '--help') { Show-Usage; exit 0 }
    if (-not $name.StartsWith('--')) { Show-Usage; Stop-Deploy "unknown argument: $name" }
    if ($Flags -contains $key) { $Values[$key] = $true; $index += 1; continue }
    if (-not $Values.ContainsKey($key) -or $Values[$key] -is [bool]) { Show-Usage; Stop-Deploy "unknown argument: $name" }
    if ($index + 1 -ge $Items.Count) { Stop-Deploy "$name needs a value" }
    $Values[$key] = [string]$Items[$index + 1]
    $index += 2
  }
  return $Values
}

function Assert-Administrator {
  if ($script:DryRun -or $Staging) { return }
  $principal = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
  if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Stop-Deploy 'run as Administrator'
  }
}

function Assert-Version([string]$Version) {
  if ($Version -notmatch '^[A-Za-z0-9._-]+$' -or $Version -match '^\.+$') {
    Stop-Deploy '--version may only hold letters, digits, . _ -'
  }
}

function Assert-ScanLogins([string]$Logins) {
  if ($Logins -and $Logins -notmatch '^[^:,\s]+:[^,\s]+(,[^:,\s]+:[^,\s]+){0,7}$') {
    Stop-Deploy 'the scan logins are user:password pairs separated by commas, at most 8, without spaces'
  }
}

function Write-Text([string]$Path, [string]$Text) {
  [IO.File]::WriteAllText($Path, $Text, (New-Object Text.UTF8Encoding $false))
}

function New-RandomName {
  return [Guid]::NewGuid().ToString('N').Substring(0, 8)
}

function Get-FileValue([string]$Path, [string]$Key) {
  if (-not (Test-Path -LiteralPath $Path)) { return '' }
  $value = ''
  foreach ($line in [IO.File]::ReadAllLines($Path)) {
    if ($line -match "^$Key=(.*)$") { $value = $Matches[1] }
  }
  return $value.Trim().Trim('"', "'")
}

function Invoke-Native([string]$File, [string[]]$Arguments) {
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try { & $File @Arguments | Out-Host } finally { $ErrorActionPreference = $previous }
  if ($LASTEXITCODE -ne 0) { Stop-Deploy "$(Split-Path -Leaf $File) $($Arguments -join ' ') exited with $LASTEXITCODE" }
}

function Copy-Tree([string]$From, [string]$To, [string[]]$Extra = @()) {
  $arguments = @($From, $To, '/E', '/NFL', '/NDL', '/NJH', '/NJS', '/NP', '/R:2', '/W:1') + $Extra
  & robocopy.exe @arguments | Out-Null
  if ($LASTEXITCODE -ge 8) { Stop-Deploy "copying $From to $To failed (robocopy $LASTEXITCODE)" }
}

function Invoke-PublicEnv([string]$Node, [string[]]$Arguments, [switch]$Quiet) {
  $source = [IO.File]::ReadAllText((Join-Path $Here 'deploy.sh'))
  $match = [regex]::Match($source, "(?s)<<'JS'\r?\n(.*?)\r?\nJS\r?\n")
  if (-not $match.Success) { Stop-Deploy 'the public_env script was not found in deploy.sh' }
  $file = Join-Path ([IO.Path]::GetTempPath()) ('samtek-public-env-' + (New-RandomName) + '.mjs')
  Write-Text $file $match.Groups[1].Value
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $output = @(& $Node $file @Arguments 2>&1 | ForEach-Object { "$_" })
    $code = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previous
    Remove-Item -LiteralPath $file -Force
  }
  if (-not $Quiet -and $code -ne 0) { $output | ForEach-Object { Write-Host $_ } }
  return @{ Code = $code; Output = $output }
}

$script:AccountWasRefused = $false
function Test-AccountRefused {
  $text = ''
  try { $text = (Test-Installation 6>&1 | Out-String -Width 4096) } catch { return $false }
  return $text -match 'refuses the (MQTT )?account'
}
function Write-AccountRefused([string]$Text) {
  if ($script:AccountWasRefused) { Write-Warn "$Text (it was already refused before this upgrade, so it does not roll the upgrade back)" } else { Write-Fail $Text }
}
function Test-BrowserAccount([string]$Release, [int]$Port, [string]$HostName) {
  $source = [IO.File]::ReadAllText((Join-Path $Here 'deploy.sh'))
  $match = [regex]::Match($source, "(?s)<<'PROBE'\r?\n(.*?)\r?\nPROBE\r?\n")
  if (-not $match.Success) { Stop-Deploy 'the mqtt_probe script was not found in deploy.sh' }
  $file = Join-Path ([IO.Path]::GetTempPath()) ('samtek-mqtt-probe-' + (New-RandomName) + '.mjs')
  Write-Text $file $match.Groups[1].Value
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $lines = @(& (Join-Path $Release 'bin\node.exe') $file $PublicEnv (Join-Path $Release 'app') "$Port" '/mqtt' $HostName 2>$null)
  } finally {
    $ErrorActionPreference = $previous
    Remove-Item -LiteralPath $file -Force
  }
  foreach ($line in $lines) {
    switch -Regex ("$line") {
      '^app ok$' { Write-Pass 'the app carries the MQTT account of public.env' }
      '^app none$' { Write-Warn 'NEXT_PUBLIC_MQTT_PASSWORD is empty: the app connects to the broker without an account' }
      '^app stale$' { Write-Fail 'the app does not carry the MQTT account of public.env: run deploy.ps1 install --reapply' }
      '^app unreadable$' { Write-Warn 'the files of the app could not be read, the MQTT account in it is not checked' }
      '^account ok$' { Write-Pass 'the broker accepts the MQTT account of public.env through /mqtt' }
      '^account refused$' { Write-AccountRefused "the broker refuses the MQTT account of public.env: check NEXT_PUBLIC_MQTT_USERNAME and NEXT_PUBLIC_MQTT_PASSWORD in $PublicEnv, then run deploy.ps1 install --reapply" }
      '^account unreachable$' { Write-Warn 'no answer from the broker through /mqtt: the MQTT account is not tested' }
      '^account code-(\d+)$' { Write-Warn "the broker answered with return code $($Matches[1])" }
    }
  }
}

function Test-ProxyConfig([string]$Release) {
  $caddy = Join-Path $Release 'bin\caddy.exe'
  if (-not (Test-Path -LiteralPath $caddy)) { Write-Fail "$caddy missing"; return }
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $output = @(& $caddy validate --config $Caddyfile --adapter caddyfile 2>&1 | ForEach-Object { "$_" })
    $code = $LASTEXITCODE
  } finally { $ErrorActionPreference = $previous }
  if ($code -eq 0) { Write-Pass 'caddy validate' }
  else {
    $reason = @($output | Where-Object { $_ -match 'Error' }) | Select-Object -Last 1
    Write-Fail "caddy validate fails: $reason"
  }
}

function Get-PinnedDownload([string]$Url, [string]$Sha256, [string]$Name) {
  $cacheFolder = Join-Path $Repo 'dist-package\.cache'
  New-Item -ItemType Directory -Force -Path $cacheFolder | Out-Null
  $target = Join-Path $cacheFolder $Name
  if (-not (Test-Path -LiteralPath $target)) {
    Write-Note "downloading $Url"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $ProgressPreference = 'SilentlyContinue'
    Invoke-WebRequest $Url -OutFile "$target.part" -UseBasicParsing
    Move-Item -LiteralPath "$target.part" -Destination $target -Force
  }
  if ((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ne $Sha256) {
    Stop-Deploy "$target does not match the pinned SHA-256: delete it and run again"
  }
  return $target
}

function Test-Junction([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) { return $false }
  return [bool]((Get-Item -LiteralPath $Path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)
}

function Get-CurrentRelease {
  if (-not (Test-Junction $Current)) { return $null }
  return [string](@((Get-Item -LiteralPath $Current -Force).Target)[0])
}

function Set-CurrentRelease([string]$Release) {
  if (Test-Path -LiteralPath $Current) {
    if (-not (Test-Junction $Current)) { Stop-Deploy "$Current is not a junction, not touched" }
    [IO.Directory]::Delete($Current)
  }
  New-Item -ItemType Junction -Path $Current -Target $Release | Out-Null
}

function Remove-Release([string]$Release) {
  if (-not (Test-Path -LiteralPath $Release)) { return }
  $link = Join-Path $Release 'app\.next\cache'
  if (Test-Junction $link) { [IO.Directory]::Delete($link) }
  Remove-Item -LiteralPath $Release -Recurse -Force
}

function Get-RegisteredService([string]$Name) {
  return Get-CimInstance Win32_Service -Filter "Name='$Name'" -ErrorAction SilentlyContinue
}

function Test-OwnService($Found, [string]$Name) {
  return $Found -and $Found.PathName -like "*$(Join-Path $ServiceDir "$Name.exe")*"
}

function Stop-VmsServices {
  if ($Staging) { Write-Note 'staging: service stop skipped'; return }
  foreach ($name in $ProxyService, $Service) {
    if ($script:DryRun) { Write-Host "  [dry-run] stop the service $name"; continue }
    $found = Get-Service -Name $name -ErrorAction SilentlyContinue
    if (-not $found -or $found.Status -eq 'Stopped') { continue }
    Stop-Service -Name $name -Force
    $found.WaitForStatus('Stopped', [TimeSpan]::FromSeconds(60))
  }
}

function Start-VmsServices {
  if ($Staging) { Write-Note 'staging: service start skipped'; return }
  foreach ($name in $Service, $ProxyService) {
    if ($script:DryRun) { Write-Host "  [dry-run] start the service $name"; continue }
    if (-not (Get-Service -Name $name -ErrorAction SilentlyContinue)) { continue }
    Start-Service -Name $name
  }
  if ($script:DryRun) { return }
  $port = Get-FileValue $EnvFile 'PORT'
  for ($i = 0; $i -lt 30; $i++) {
    if ((Get-HttpStatus ([int]$port) '/login' 'localhost') -eq 200) { return }
    Start-Sleep -Seconds 1
  }
}

function Test-PortInUse([int]$Port) {
  $listeners = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
  return [bool]($listeners | Where-Object { $_.Port -eq $Port })
}

function Get-HttpStatus([int]$Port, [string]$Path, [string]$HostName, [switch]$WebSocket) {
  $client = New-Object Net.Sockets.TcpClient
  try {
    $client.ReceiveTimeout = 8000
    $client.SendTimeout = 8000
    $client.Connect('127.0.0.1', $Port)
    $lines = @("GET $Path HTTP/1.1", "Host: $HostName")
    if ($WebSocket) {
      $lines += 'Connection: Upgrade', 'Upgrade: websocket', 'Sec-WebSocket-Version: 13', 'Sec-WebSocket-Key: c2Ftc2FtcGxlbm9uY2UxMg==', 'Sec-WebSocket-Protocol: mqtt'
    } else {
      $lines += 'Connection: close'
    }
    $request = [Text.Encoding]::ASCII.GetBytes(($lines -join "`r`n") + "`r`n`r`n")
    $stream = $client.GetStream()
    $stream.Write($request, 0, $request.Length)
    $reader = New-Object IO.StreamReader $stream
    $status = $reader.ReadLine()
    if ($status -match '^HTTP/1\.[01] (\d{3})') { return [int]$Matches[1] }
    return 0
  } catch {
    return 0
  } finally {
    $client.Close()
  }
}

function Get-LocalAddress {
  $found = Get-NetIPConfiguration -ErrorAction SilentlyContinue |
    Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
  if ($found) { return @($found.IPv4Address)[0].IPAddress }
  return 'localhost'
}

function Initialize-Folders {
  foreach ($folder in $Prefix, $Releases, $ServiceDir, $Data, $Cache, $CaddyData, $Logs, (Join-Path $Logs 'vms'), (Join-Path $Logs 'proxy'), $Backups) {
    if ($script:DryRun) { Write-Host "  [dry-run] create $folder" }
    else { New-Item -ItemType Directory -Force -Path $folder | Out-Null }
  }
  if ($script:DryRun -or $Staging) { return }
  foreach ($folder in $Data, $Backups) {
    Invoke-Native icacls.exe @($folder, '/inheritance:r', '/grant:r', '*S-1-5-32-544:(OI)(CI)F', '*S-1-5-18:(OI)(CI)F', '/Q')
  }
}

function Install-Release($o) {
  $release = Join-Path $Releases $o['version']
  if ((Test-Path -LiteralPath $release) -and -not $o['reapply']) {
    Write-Note "release $($o['version']) already present, files kept"
    return $false
  }
  Write-Note "copying release $($o['version'])"
  if ($script:DryRun) { Write-Host "  [dry-run] copy $($o['from']) to $release"; return $true }
  $partial = "$release.partial"
  Remove-Release $partial
  Copy-Tree $o['from'] $partial
  $link = Join-Path $partial 'app\.next\cache'
  if (Test-Path -LiteralPath $link) { Remove-Item -LiteralPath $link -Recurse -Force }
  Remove-Release $release
  Move-Item -LiteralPath $partial -Destination $release
  New-Item -ItemType Junction -Path (Join-Path $release 'app\.next\cache') -Target $Cache | Out-Null
  return $true
}

function Initialize-Config($o) {
  if (Test-Path -LiteralPath $EnvFile) {
    Write-Note "$EnvFile exists, not touched"
    return
  }
  $apiUrl = $o['api-url']
  if (-not $apiUrl) {
    $apiPort = Get-FileValue $ApiEnv 'PORT'
    if ($apiPort) { $apiUrl = "http://127.0.0.1:$apiPort" }
  }
  if (-not $apiUrl) { Stop-Deploy 'the API address is unknown: pass --api-url (no samtek-api found on this machine)' }
  $publicUrl = $o['public-url'].TrimEnd('/')
  if (-not $publicUrl) {
    $publicUrl = "http://$(Get-LocalAddress)"
    if ($o['http-port'] -ne '80') { $publicUrl += ":$($o['http-port'])" }
  }
  $secure = 'false'
  if ($publicUrl -like 'https://*') { $secure = 'true' }
  $logins = $o['scan-logins']
  if (-not $logins) { $logins = Get-FileValue (Join-Path $Repo '.env.example') 'NEXT_PUBLIC_SCAN_LOGINS' }
  Assert-ScanLogins $logins
  Write-Note "writing $EnvFile (API $apiUrl, public $publicUrl)"
  if ($script:DryRun) { Write-Host "  [dry-run] create $EnvFile and $PublicEnv"; return }
  $wsUrl = ''
  if ($o['mqtt-ws']) { $wsUrl = ($publicUrl -replace '^http', 'ws') + '/mqtt' }
  Write-Text $PublicEnv ((@(
        "NEXT_PUBLIC_MQTT_WS_URL=$wsUrl"
        "NEXT_PUBLIC_MQTT_USERNAME=$($o['mqtt-username'])"
        "NEXT_PUBLIC_MQTT_PASSWORD=$($o['mqtt-password'])"
        "NEXT_PUBLIC_SCAN_LOGINS=$logins"
        'NEXT_PUBLIC_CAMERA_WEB='
      ) -join "`n") + "`n")
  Write-Text $EnvFile ((@(
        'NODE_ENV=production'
        'HOSTNAME=127.0.0.1'
        "PORT=$($o['port'])"
        "CENTRAL_API_URL=$apiUrl"
        'EDGE_TIMEOUT_MS=8000'
        "COOKIE_SECURE=$secure"
        'MAP_MATCHING_URL='
      ) -join "`n") + "`n")
}

function Set-BrokerDefaults($o) {
  $o['mqtt-username'] = ''
  $o['mqtt-password'] = ''
  $client = Join-Path $DataRoot 'Samtek\mosquitto\conf\client.env'
  $port = Get-FileValue $client 'MQTT_WS_PORT'
  if (-not $port) { return }
  $listener = "$(Get-FileValue $client 'MQTT_WS_HOST'):$port"
  if (-not $o['mqtt-ws']) { $o['mqtt-ws'] = $listener }
  if ($o['mqtt-ws'] -ne $listener) { return }
  $o['mqtt-username'] = Get-FileValue $client 'MQTT_USERNAME'
  $o['mqtt-password'] = Get-FileValue $client 'MQTT_PASSWORD'
}

function Write-PublicValues($o, [bool]$Fresh) {
  if ($script:DryRun) { Write-Host '  [dry-run] write the browser values into the app'; return }
  $release = Join-Path $Releases $o['version']
  $node = Join-Path $release 'bin\node.exe'
  $app = Join-Path $release 'app'
  if (-not $Fresh -and (Invoke-PublicEnv $node @('--check', $app) -Quiet).Code -eq 0) { return }
  Write-Note 'writing the browser values into the app'
  if ((Invoke-PublicEnv $node @('--apply', $app, $PublicEnv, (Join-Path $release 'placeholders'))).Code -ne 0) { Stop-Deploy 'the browser values could not be written into the app' }
}
function Invoke-Account([object[]]$Items) {
  if ($Items.Count) { Show-Usage; Stop-Deploy "unknown argument: $($Items[0])" }
  Assert-Administrator
  $release = Get-CurrentRelease
  if (-not $release) { Stop-Deploy "nothing installed at $Prefix" }
  $code = (Invoke-PublicEnv (Join-Path $release 'bin\node.exe') @('--rebake', (Join-Path $release 'app'), $PublicEnv, (Join-Path $release 'placeholders')) -Quiet).Code
  if ($code -eq 3) { Stop-Deploy 'this release was installed by an older deploy.ps1, which kept no copy of the files to rewrite: run deploy.ps1 install --reapply from its package' }
  if ($code -ne 0) { Stop-Deploy 'the browser values could not be written into the app' }
  Write-Note "the browser values of $PublicEnv are in the app"
  $running = Get-Service -Name $Service -ErrorAction SilentlyContinue
  if ($running -and $running.Status -eq 'Running') { Restart-Service -Name $Service -Force }
}

function Write-Caddyfile($o) {
  if ($o['no-proxy']) { return }
  if ((Test-Path -LiteralPath $Caddyfile) -and -not $o['rewrite-proxy']) {
    Write-Note "$Caddyfile exists, not touched (--rewrite-proxy writes it again)"
    return
  }
  $site = "http://:$($o['http-port'])"
  if ($o['server-name'] -ne '_') { $site = "http://$($o['server-name']):$($o['http-port'])" }
  $mqtt = ''
  if ($o['mqtt-ws']) {
    $mqtt = @"

  handle /mqtt {
    rewrite * /
    reverse_proxy $($o['mqtt-ws'])
  }
"@
  }
  $note = ''
  if ($o['mqtt-ws']) { $note = " (/mqtt -> $($o['mqtt-ws']))" }
  Write-Note "writing $Caddyfile$note"
  if ($script:DryRun) { Write-Host "  [dry-run] write $Caddyfile"; return }
  $text = @"
# samtek-deploy: managed by deploy/deploy.ps1, do not edit
{
  admin off
  auto_https off
  persist_config off
}

$site {$mqtt
  handle {
    request_body {
      max_size 50MB
    }
    reverse_proxy 127.0.0.1:$($o['port']) {
      header_up X-Real-IP {remote_host}
    }
  }
}
"@
  Write-Text $Caddyfile (($text -replace "`r`n", "`n") + "`n")
}

function Install-ServiceDefinition([string]$Name) {
  $wrapper = Join-Path $ServiceDir "$Name.exe"
  $definition = Join-Path $ServiceDir "$Name.xml"
  $account = "NT SERVICE\$Name"
  if ($script:DryRun) { Write-Host "  [dry-run] write $definition and register the service $Name as $account"; return }
  $existing = $null
  if (-not $Staging) {
    $existing = Get-RegisteredService $Name
    if ($existing -and -not (Test-OwnService $existing $Name)) {
      Stop-Deploy "a service named $Name exists and was not made by this installer ($($existing.PathName)): remove it first"
    }
  }
  if (-not (Test-Path -LiteralPath $wrapper)) {
    Copy-Item -LiteralPath (Join-Path $Releases "$($script:Installing)\bin\WinSW.exe") -Destination $wrapper
  }
  $xml = [IO.File]::ReadAllText((Join-Path $Here "$Name.xml"))
  $xml = $xml.Replace('@@PREFIX@@', [Security.SecurityElement]::Escape($Prefix)).Replace('@@DATA@@', [Security.SecurityElement]::Escape($Data))
  Write-Text $definition $xml
  if ($Staging) { Write-Note "staging: service $Name not registered"; return }
  if (-not $existing) {
    Invoke-Native $wrapper @('install')
    Invoke-Native sc.exe @('config', $Name, 'obj=', $account)
  }
  if ($Name -eq $Service) {
    Invoke-Native icacls.exe @($EnvFile, '/grant:r', "${account}:R", '/Q')
    Invoke-Native icacls.exe @($Cache, '/grant:r', "${account}:(OI)(CI)M", '/Q')
    Invoke-Native icacls.exe @((Join-Path $Logs 'vms'), '/grant:r', "${account}:(OI)(CI)M", '/Q')
  } else {
    Invoke-Native icacls.exe @($Caddyfile, '/grant:r', "${account}:R", '/Q')
    Invoke-Native icacls.exe @($CaddyData, '/grant:r', "${account}:(OI)(CI)M", '/Q')
    Invoke-Native icacls.exe @((Join-Path $Logs 'proxy'), '/grant:r', "${account}:(OI)(CI)M", '/Q')
  }
}

function Resolve-Version([string]$Version) {
  if (-not $Version) {
    $file = Join-Path $Repo 'VERSION'
    if (-not (Test-Path -LiteralPath $file)) { Stop-Deploy '--version is required outside a package' }
    $Version = [IO.File]::ReadAllText($file).Trim()
  }
  Assert-Version $Version
  return $Version
}

function Resolve-From([string]$From) {
  if (-not $From) { $From = Join-Path $Repo 'payload' }
  foreach ($file in 'bin\node.exe', 'bin\caddy.exe', 'bin\WinSW.exe', 'app\server.js') {
    if (-not (Test-Path -LiteralPath (Join-Path $From $file) -PathType Leaf)) { Stop-Deploy "$From has no ${file}: give the payload folder of an extracted package with --from" }
  }
  return (Resolve-Path -LiteralPath $From).Path
}

function Invoke-Package([object[]]$Items) {
  $o = Read-Options $Items @{ out = (Join-Path $Repo 'dist-package'); version = ''; worktree = $false } @('worktree')
  if (-not (Test-Path -LiteralPath (Join-Path $Repo 'node_modules'))) { Stop-Deploy "$Repo\node_modules missing: run npm install" }
  $nodeCommand = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $nodeCommand) { Stop-Deploy 'node is required' }
  $node = (& $nodeCommand.Source -p 'process.execPath')
  $version = $o['version']
  if (-not $version) { $version = (& git -C $Repo describe --always --dirty) }
  Assert-Version $version
  $winsw = Get-PinnedDownload $WinSwUrl $WinSwSha256 'WinSW.exe'
  $caddyZip = Get-PinnedDownload $CaddyUrl $CaddySha256 'caddy.zip'
  $work = Join-Path ([IO.Path]::GetTempPath()) ('svp-' + (New-RandomName))
  $src = Join-Path $work 's'
  $stage = Join-Path $work 'o'
  $name = "samtek-vms-$version-windows-x64"
  $root = Join-Path $stage $name
  $savedPath = $env:PATH
  $buildKeys = @('SAMTEK_STANDALONE', 'NEXT_TELEMETRY_DISABLED')
  try {
    New-Item -ItemType Directory -Force -Path $src | Out-Null
    if ($o['worktree']) {
      Write-Note 'copying the working tree'
      Copy-Tree $Repo $src @('/XD', (Join-Path $Repo 'node_modules'), (Join-Path $Repo '.next'), (Join-Path $Repo '.git'), (Join-Path $Repo 'logs'), (Join-Path $Repo 'dist-package'), '/XF', '.env.local', '.env.production', '.env.production.local', '.env.development', '.env.development.local', '.env')
    } else {
      Write-Note 'exporting HEAD'
      $archive = Join-Path $work 'head.tar'
      Invoke-Native git @('-C', $Repo, 'archive', '--output', $archive, 'HEAD')
      Invoke-Native "$env:SystemRoot\System32\tar.exe" @('-xf', $archive, '-C', $src)
    }
    Write-Note 'copying node_modules'
    Copy-Tree (Join-Path $Repo 'node_modules') (Join-Path $src 'node_modules')
    $env:PATH = "$(Split-Path -Parent $node);$savedPath"
    $env:SAMTEK_STANDALONE = '1'
    $env:NEXT_TELEMETRY_DISABLED = '1'
    $placeholders = Invoke-PublicEnv $node @('--print-build-env')
    if ($placeholders.Code -ne 0) { Stop-Deploy 'the placeholders could not be read from deploy.sh' }
    foreach ($line in $placeholders.Output) {
      $key, $value = $line -split '=', 2
      $buildKeys += $key
      [Environment]::SetEnvironmentVariable($key, $value)
    }
    Push-Location -LiteralPath $src
    try {
      Invoke-Native $node @('scripts/dev.mjs', 'worker')
      Write-Note 'building (Next.js, standalone)'
      $log = Join-Path $work 'build.log'
      cmd.exe /d /c "`"`"$node`" node_modules\next\dist\bin\next build > `"$log`" 2>&1`""
      if ($LASTEXITCODE -ne 0) {
        Get-Content -LiteralPath $log -Tail 30 | ForEach-Object { Write-Host $_ }
        Stop-Deploy 'next build failed'
      }
    } finally { Pop-Location }
    $standalone = Join-Path $src '.next\standalone'
    if (-not (Test-Path -LiteralPath (Join-Path $standalone 'server.js'))) { Stop-Deploy 'the build made no standalone server.js (is SAMTEK_STANDALONE read by next.config.ts?)' }
    $app = Join-Path $root 'payload\app'
    New-Item -ItemType Directory -Force -Path (Join-Path $root 'payload\bin'), (Join-Path $root 'deploy') | Out-Null
    Copy-Tree $standalone $app
    Copy-Tree (Join-Path $src '.next\static') (Join-Path $app '.next\static')
    if (Test-Path -LiteralPath (Join-Path $src 'public')) { Copy-Tree (Join-Path $src 'public') (Join-Path $app 'public') }
    $appCache = Join-Path $app '.next\cache'
    if (Test-Path -LiteralPath $appCache) { Remove-Item -LiteralPath $appCache -Recurse -Force }
    $sharp = @(Get-ChildItem -LiteralPath (Join-Path $app 'node_modules\@img') -Directory -Filter 'sharp-win32-*' -ErrorAction SilentlyContinue)
    if (-not $sharp.Count) { Stop-Deploy 'the standalone build has no @img/sharp-win32-* package' }
    foreach ($package in $sharp) {
      $library = Join-Path $src "node_modules\@img\$($package.Name)\lib"
      Copy-Tree $library (Join-Path $package.FullName 'lib')
      foreach ($traced in @(Get-ChildItem -LiteralPath (Join-Path $app '.next\node_modules') -Recurse -Directory -Filter "$($package.Name)*" -ErrorAction SilentlyContinue)) {
        Copy-Tree $library (Join-Path $traced.FullName 'lib')
      }
    }
    Copy-Item -LiteralPath $node -Destination (Join-Path $root 'payload\bin\node.exe')
    Copy-Item -LiteralPath $winsw -Destination (Join-Path $root 'payload\bin\WinSW.exe')
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $caddyArchive = [IO.Compression.ZipFile]::OpenRead($caddyZip)
    try {
      [IO.Compression.ZipFileExtensions]::ExtractToFile($caddyArchive.GetEntry('caddy.exe'), (Join-Path $root 'payload\bin\caddy.exe'))
    } finally { $caddyArchive.Dispose() }
    foreach ($file in 'deploy.ps1', 'deploy.sh', "$Service.xml", "$ProxyService.xml") {
      Copy-Item -LiteralPath (Join-Path $Here $file) -Destination (Join-Path $root 'deploy')
    }
    Copy-Item -LiteralPath (Join-Path $Repo '.env.example') -Destination $root
    Write-Text (Join-Path $root 'VERSION') $version
    Write-Note 'checking the placeholders are in the build'
    if ((Invoke-PublicEnv $node @('--require', $app)).Code -ne 0) { Stop-Deploy 'a NEXT_PUBLIC placeholder is not in the build: the VMS no longer reads it' }
    $sums = Get-ChildItem -LiteralPath $root -Recurse -File -Force | Sort-Object FullName | ForEach-Object {
      $relative = $_.FullName.Substring($root.Length + 1).Replace('\', '/')
      "$((Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLower())  ./$relative"
    }
    Write-Text (Join-Path $root 'SHA256SUMS') (($sums -join "`n") + "`n")
    New-Item -ItemType Directory -Force -Path $o['out'] | Out-Null
    $zip = Join-Path (Resolve-Path -LiteralPath $o['out']).Path "$name.zip"
    if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }
    [IO.Compression.ZipFile]::CreateFromDirectory($stage, $zip)
    Write-Text "$zip.sha256" "$((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLower())  $name.zip`n"
    Write-Note "wrote $zip ($([int]((Get-Item -LiteralPath $zip).Length / 1MB)) MB)"
  } finally {
    $env:PATH = $savedPath
    foreach ($key in $buildKeys) { [Environment]::SetEnvironmentVariable($key, $null) }
    if (Test-Path -LiteralPath $work) {
      cmd.exe /d /c "rmdir /s /q `"$work`""
    }
  }
}

function Install-Vms($o) {
  Initialize-Folders
  if ($o['reapply']) { Stop-VmsServices }
  $fresh = Install-Release $o
  Initialize-Config $o
  Write-PublicValues $o $fresh
  Write-Caddyfile $o
  $script:Installing = $o['version']
  Install-ServiceDefinition $Service
  if (-not $o['no-proxy'] -and ($script:DryRun -or (Test-Path -LiteralPath $Caddyfile))) { Install-ServiceDefinition $ProxyService }
  Stop-VmsServices
  if ($script:DryRun) { Write-Host "  [dry-run] point $Current at release $($o['version'])" }
  else { Set-CurrentRelease (Join-Path $Releases $o['version']) }
  if ($o['no-start']) { Write-Note 'not started (--no-start)' } else { Start-VmsServices }
  Write-Note "done: release $($o['version']). Open the VMS at the public address; verify with deploy.ps1 verify"
}

function Invoke-Install([object[]]$Items) {
  $o = Read-Options $Items @{
    from = ''; version = ''; port = '7300'; 'http-port' = '80'; 'server-name' = '_'; 'public-url' = ''; 'api-url' = ''
    'scan-logins' = ''; 'mqtt-ws' = ''; 'no-proxy' = $false; reapply = $false; 'rewrite-proxy' = $false; 'no-start' = $false; 'dry-run' = $false
  } @('no-proxy', 'reapply', 'rewrite-proxy', 'no-start', 'dry-run')
  $script:DryRun = $o['dry-run']
  Set-BrokerDefaults $o
  if ($o['port'] -notmatch '^\d+$' -or $o['http-port'] -notmatch '^\d+$') { Stop-Deploy 'ports must be numbers' }
  if ($o['server-name'] -notmatch '^[A-Za-z0-9._*-]+$') { Stop-Deploy '--server-name may only hold letters, digits, . _ * -' }
  if ($o['mqtt-ws'] -and $o['mqtt-ws'] -notmatch '^[A-Za-z0-9._-]+:\d+$') { Stop-Deploy '--mqtt-ws is host:port' }
  Assert-ScanLogins $o['scan-logins']
  Assert-Administrator
  $o['from'] = Resolve-From $o['from']
  $o['version'] = Resolve-Version $o['version']
  if (-not (Get-CurrentRelease) -and (Test-PortInUse ([int]$o['port']))) { Stop-Deploy "port $($o['port']) is already in use: choose another with --port" }
  if (-not $o['no-proxy'] -and ($o['rewrite-proxy'] -or -not (Test-Path -LiteralPath $Caddyfile)) -and -not (Get-CurrentRelease) -and (Test-PortInUse ([int]$o['http-port']))) {
    Stop-Deploy "port $($o['http-port']) is already in use: choose another with --http-port, or free it"
  }
  Install-Vms $o
}

function Restore-Previous([string]$Previous) {
  Write-Note "ROLLBACK to $(Split-Path -Leaf $Previous)"
  try { Stop-VmsServices } catch { Write-Note "the services could not be stopped: $_" }
  Set-CurrentRelease $Previous
  try { Start-VmsServices } catch { Write-Note "the services could not be started: $_" }
  Write-Note "rolled back; the files of the failed attempt stay in $Releases"
}

function Invoke-Upgrade([object[]]$Items) {
  $o = Read-Options $Items @{ from = ''; version = ''; keep = '3'; 'no-verify' = $false; 'dry-run' = $false } @('no-verify', 'dry-run')
  $script:DryRun = $o['dry-run']
  if ($o['keep'] -notmatch '^\d+$' -or [int]$o['keep'] -lt 2) { Stop-Deploy '--keep must be a number of at least 2' }
  Assert-Administrator
  $previous = Get-CurrentRelease
  if (-not $previous) { Stop-Deploy "nothing installed at $Prefix (use deploy.ps1 install first)" }
  if (-not (Test-Path -LiteralPath (Join-Path $previous 'app\server.js'))) { Stop-Deploy "current release $previous is missing: the install is broken, repair it with deploy.ps1 install from the new package" }
  if (-not (Test-Path -LiteralPath $EnvFile)) { Stop-Deploy "$EnvFile missing" }
  $from = Resolve-From $o['from']
  $version = Resolve-Version $o['version']
  if ((Split-Path -Leaf $previous) -eq $version) { Stop-Deploy "release $version is already the active one" }
  Write-Note "upgrading $(Split-Path -Leaf $previous) -> $version"
  if ($script:DryRun) {
    Stop-VmsServices
    Write-Host "  [dry-run] install release $version, start, verify"
    Write-Note 'dry-run: stopping here'
    return
  }
  $script:AccountWasRefused = (-not $o['no-verify']) -and (Test-AccountRefused)
  $backup = Join-Path $Backups (Get-Date -Format 'yyyyMMdd-HHmmss')
  New-Item -ItemType Directory -Force -Path $backup | Out-Null
  foreach ($file in $EnvFile, $PublicEnv, $Caddyfile) {
    if (Test-Path -LiteralPath $file) { Copy-Item -LiteralPath $file -Destination $backup }
  }
  Write-Text (Join-Path $backup 'previous-release') (Split-Path -Leaf $previous)
  try {
    Install-Vms @{
      from = $from; version = $version; reapply = $false; 'no-start' = $true
      'no-proxy' = (-not (Test-Path -LiteralPath $Caddyfile)); 'rewrite-proxy' = $false
    }
  } catch {
    Write-Note "install step failed: $_"
    Restore-Previous $previous
    Stop-Deploy 'install step failed'
  }
  $healthy = $true
  try { Start-VmsServices } catch { Write-Note "the services did not start: $_"; $healthy = $false }
  if (-not $o['no-verify']) {
    if (-not $healthy -or -not (Test-Installation)) {
      Restore-Previous $previous
      Stop-Deploy "verify failed after the upgrade, rolled back to $(Split-Path -Leaf $previous)"
    }
  }
  $active = Get-CurrentRelease
  $index = 0
  foreach ($release in Get-ChildItem -LiteralPath $Releases -Directory | Sort-Object CreationTime -Descending) {
    $index += 1
    if ($index -le [int]$o['keep'] -or $release.FullName -eq $active -or $release.FullName -eq $previous) { continue }
    Write-Note "removing old release $($release.Name)"
    Remove-Release $release.FullName
  }
  Write-Note "upgrade to $version done"
}

function Confirm-Phrase([string]$Phrase) {
  if ($script:DryRun) { Write-Note "dry-run: would ask for '$Phrase'"; return }
  if ([Console]::IsInputRedirected) { Stop-Deploy 'this needs a terminal to type the confirmation' }
  if ((Read-Host "Type '$Phrase' to continue") -cne $Phrase) { Stop-Deploy 'not confirmed, nothing removed' }
}

function Remove-Owned([string]$Path) {
  if (@($Prefix, $EnvFile, $PublicEnv, $Caddyfile, $Cache, $CaddyData, $Logs) -notcontains $Path) { Stop-Deploy "refusing to remove $Path" }
  if (-not (Test-Path -LiteralPath $Path)) { return }
  Write-Note "removing $Path"
  if ($script:DryRun) { Write-Host "  [dry-run] remove $Path"; return }
  if ($Path -eq $Prefix) {
    if (Test-Junction $Current) { [IO.Directory]::Delete($Current) }
    if (Test-Path -LiteralPath $Releases) {
      foreach ($release in Get-ChildItem -LiteralPath $Releases -Directory) { Remove-Release $release.FullName }
    }
  }
  Remove-Item -LiteralPath $Path -Recurse -Force
}

function Invoke-Uninstall([object[]]$Items) {
  $o = Read-Options $Items @{ 'purge-config' = $false; 'purge-data' = $false; 'dry-run' = $false } @('purge-config', 'purge-data', 'dry-run')
  $script:DryRun = $o['dry-run']
  Assert-Administrator
  if ($o['purge-data']) {
    Write-Host "This deletes $Cache, $CaddyData and $Logs"
    Confirm-Phrase 'delete samtek vms data'
  }
  Stop-VmsServices
  if (-not $Staging) {
    foreach ($name in $ProxyService, $Service) {
      $existing = Get-RegisteredService $name
      if (Test-OwnService $existing $name) {
        if ($script:DryRun) { Write-Host "  [dry-run] remove the service $name" }
        else { Invoke-Native sc.exe @('delete', $name) }
      } elseif ($existing) {
        Write-Note "the service $name was not made by this installer, left in place"
      }
    }
  }
  Remove-Owned $Prefix
  if ($o['purge-config']) { foreach ($path in $EnvFile, $PublicEnv, $Caddyfile) { Remove-Owned $path } }
  if ($o['purge-data']) { foreach ($path in $Cache, $CaddyData, $Logs) { Remove-Owned $path } }
  Write-Note 'done'
}

function Write-Pass([string]$Text) { Write-Host "  ok    $Text" }
function Write-Warn([string]$Text) { Write-Host "  warn  $Text" }
function Write-Fail([string]$Text) { Write-Host "  FAIL  $Text"; $script:Failed = $true }

function Get-ServiceChild([string]$Name) {
  $found = Get-RegisteredService $Name
  if (-not $found -or -not $found.ProcessId) { return '' }
  return "$(@(Get-CimInstance Win32_Process -Filter "ParentProcessId=$($found.ProcessId) AND Name<>'conhost.exe'" | ForEach-Object ProcessId) -join ' ')"
}

function Test-Installation {
  $script:Failed = $false
  Write-Host 'release'
  $release = Get-CurrentRelease
  if (-not $release) { Write-Fail "$Current is not a junction" }
  else {
    Write-Pass "current -> $release"
    $node = Join-Path $release 'bin\node.exe'
    if (Test-Path -LiteralPath $node) {
      Write-Pass "node $(& $node --version)"
      if (Test-Path -LiteralPath (Join-Path $release 'app\server.js')) { Write-Pass 'app\server.js' } else { Write-Fail "$release\app\server.js missing" }
      if ((Invoke-PublicEnv $node @('--check', (Join-Path $release 'app')) -Quiet).Code -eq 0) { Write-Pass 'the browser values are written into the app (no placeholder left)' }
      else { Write-Fail 'placeholders are still in the app: run deploy.ps1 install --reapply' }
    } else { Write-Fail "$node missing" }
    if (Test-Junction (Join-Path $release 'app\.next\cache')) { Write-Pass "cache folder is linked to $Cache" } else { Write-Fail '.next\cache link broken' }
  }

  Write-Host 'config'
  foreach ($file in $EnvFile, $PublicEnv) {
    $leaf = Split-Path -Leaf $file
    if (-not (Test-Path -LiteralPath $file)) { Write-Fail "$file missing"; continue }
    if ($Staging) { Write-Warn "staging: permission of $leaf not checked"; continue }
    $open = @((Get-Acl -LiteralPath $file).GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]) |
        Where-Object { $_.AccessControlType -eq 'Allow' -and $_.IdentityReference.Value -in 'S-1-1-0', 'S-1-5-11', 'S-1-5-32-545' })
    if ($open.Count) { Write-Fail "$leaf is readable by every user" } else { Write-Pass "$leaf is not readable by every user" }
  }
  $api = Get-FileValue $EnvFile 'CENTRAL_API_URL'
  if ($api) { Write-Pass "CENTRAL_API_URL $api" } else { Write-Fail 'CENTRAL_API_URL empty' }
  if (Get-FileValue $PublicEnv 'NEXT_PUBLIC_MQTT_WS_URL') { Write-Pass 'browser MQTT address set' } else { Write-Warn 'NEXT_PUBLIC_MQTT_WS_URL empty: the live panels get no MQTT' }

  $hasProxy = Test-Path -LiteralPath $Caddyfile
  Write-Host 'service'
  if ($Staging) { Write-Warn 'staging: services not checked' }
  else {
    $names = @($Service)
    if ($hasProxy) { $names += $ProxyService }
    $before = @{}
    foreach ($name in $names) {
      $found = Get-RegisteredService $name
      if (-not $found) { Write-Fail "$name is not registered" }
      elseif ($found.State -ne 'Running') { Write-Fail "$name is $($found.State)" }
      elseif ($found.StartMode -ne 'Auto') { Write-Fail "$name start mode is $($found.StartMode)" }
      else { Write-Pass "$name running, starts at boot"; $before[$name] = Get-ServiceChild $name }
    }
    if ($before.Count) {
      $settle = 20
      if ($env:SAMTEK_VERIFY_SETTLE_SECONDS) { $settle = [int]$env:SAMTEK_VERIFY_SETTLE_SECONDS }
      Write-Host "  wait  ${settle}s to see whether they stay up"
      Start-Sleep -Seconds $settle
      foreach ($name in @($before.Keys)) {
        $after = Get-ServiceChild $name
        if (-not $after) { Write-Fail "$name has no running process" }
        elseif ($before[$name] -ne $after) { Write-Fail "$name restarted during the settle time" }
        else { Write-Pass "$name stayed up (pid $after)" }
      }
    }
  }

  Write-Host 'network'
  $port = Get-FileValue $EnvFile 'PORT'
  if (-not $port) { $port = '7300' }
  $listeners = @([Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object { $_.Port -eq [int]$port })
  if (-not $listeners.Count) { Write-Fail "port $port not listening" }
  else {
    $outside = @($listeners | Where-Object { $_.Address.ToString() -ne '127.0.0.1' })
    if ($outside.Count) { Write-Fail "port $port listens on $($outside[0].Address): the VMS is reachable without the proxy" }
    else { Write-Pass "Node listens on 127.0.0.1:$port only" }
    $status = Get-HttpStatus ([int]$port) '/login' 'localhost'
    if ($status -eq 200) { Write-Pass '/login answers 200' } else { Write-Fail "/login answered $status" }
  }
  if (-not $hasProxy) { Write-Warn "no ${Caddyfile}: the proxy is not set up by this installer" }
  else {
    if ($release) { Test-ProxyConfig $release }
    $text = [IO.File]::ReadAllText($Caddyfile)
    $site = [regex]::Match($text, '(?m)^http://([^:\s]*):(\d+) \{')
    $hostName = $site.Groups[1].Value
    if (-not $hostName) { $hostName = 'localhost' }
    $hostName = $hostName.Replace('*', 'samtek')
    $httpPort = [int]$site.Groups[2].Value
    $status = Get-HttpStatus $httpPort '/login' $hostName
    if ($status -eq 200) { Write-Pass "the proxy on $httpPort forwards /login (200)" } else { Write-Fail "the proxy on $httpPort answered $status for /login" }
    if ($text -match 'handle /mqtt') {
      $status = Get-HttpStatus $httpPort '/mqtt' $hostName -WebSocket
      if ($status -eq 101) {
        Write-Pass '/mqtt reaches the broker (WebSocket handshake 101)'
        if ($release) { Test-BrowserAccount $release $httpPort $hostName }
      } else { Write-Fail "/mqtt answered $status, not 101" }
    } else {
      Write-Warn 'no /mqtt in the Caddyfile: the browser has no MQTT path'
    }
  }

  return -not $script:Failed
}

function Invoke-Verify([object[]]$Items) {
  $null = Read-Options $Items @{} @()
  Assert-Administrator
  if (Test-Installation) { Write-Host 'verify: ok'; return }
  Write-Host 'verify: FAILED'
  exit 1
}

$script:Installing = ''
if ($args.Count -eq 0) { Show-Usage; exit 1 }
$command = [string]$args[0]
$rest = @()
if ($args.Count -gt 1) { $rest = @($args[1..($args.Count - 1)]) }
try {
  switch ($command) {
    'package' { Invoke-Package $rest }
    'install' { Invoke-Install $rest }
    'upgrade' { Invoke-Upgrade $rest }
    'uninstall' { Invoke-Uninstall $rest }
    'verify' { Invoke-Verify $rest }
    'account' { Invoke-Account $rest }
    { $_ -in '-h', '--help' } { Show-Usage }
    default { Show-Usage; Stop-Deploy "unknown command: $command" }
  }
} catch {
  [Console]::Error.WriteLine("deploy.ps1: $($_.Exception.Message)")
  exit 1
}
