# Ships the current source to the VPS and runs setup.sh there (install, build, restart).
#   .\infra\vps\deploy.ps1 -HostName 54.x.x.x -Key C:\path\to\aws-key.pem
#   .\infra\vps\deploy.ps1 -HostName 54.x.x.x -Key ...pem -Site aurum.example.com   # with a domain and HTTPS
# Local .env files, node_modules, .next and .tasks never leave this computer.
param(
  [Parameter(Mandatory = $true)][string]$HostName,
  [Parameter(Mandatory = $true)][string]$Key,
  [string]$User = "ubuntu",
  [string]$Site = "",
  # optional: other addresses that redirect to -Site, space separated (e.g. "www.aurumnet.xyz old.example")
  [string]$Redirect = "",
  # optional: a local env file (ADMIN_PASSWORD=..., NET_SECRET=... etc.) installed on the server as /etc/aurum/web.env.
  # NEXT_PUBLIC_* values are baked in at build time, so this deploy rebuilds with them.
  [string]$EnvFile = ""
)
$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$tgz = Join-Path $env:TEMP "aurum-$stamp.tgz"
$ssh = @("-i", $Key, "-o", "BatchMode=yes", "-o", "StrictHostKeyChecking=accept-new")

Write-Host "==> packing source"
tar -czf $tgz -C $root --exclude=node_modules --exclude=.next --exclude=.tasks --exclude=.claude --exclude=".env*" --exclude=tsconfig.tsbuildinfo `
  app components lib public scripts infra package.json package-lock.json next.config.ts tsconfig.json next-env.d.ts eslint.config.mjs
if (-not (Test-Path $tgz)) { throw "packing failed" }

Write-Host "==> uploading to $User@$HostName"
# Windows PowerShell turns anything a native program writes to stderr (npm warnings, build progress)
# into an error record; with "Stop" that aborts the script mid-build. Judge ssh/scp by exit code instead.
$ErrorActionPreference = "Continue"
scp @ssh $tgz (Join-Path $PSScriptRoot "setup.sh") "${User}@${HostName}:/tmp/"
if ($LASTEXITCODE -ne 0) { throw "upload failed" }
$sudo = if ($User -eq "root") { "" } else { "sudo " }
if ($EnvFile) {
  if (-not (Test-Path $EnvFile)) { throw "env file not found: $EnvFile" }
  scp @ssh $EnvFile "${User}@${HostName}:/tmp/aurum-web.env"
  if ($LASTEXITCODE -ne 0) { throw "env upload failed" }
  ssh @ssh "$User@$HostName" "${sudo}install -d -m 755 /etc/aurum && ${sudo}install -m 640 /tmp/aurum-web.env /etc/aurum/web.env && rm -f /tmp/aurum-web.env"
  if ($LASTEXITCODE -ne 0) { throw "env install failed" }
  Write-Host "==> env installed as /etc/aurum/web.env"
}
ssh @ssh -o ServerAliveInterval=30 "$User@$HostName" "${sudo}bash /tmp/setup.sh /tmp/aurum-$stamp.tgz '$Site' '$Redirect' 2>&1; rc=`$?; rm -f /tmp/aurum-$stamp.tgz /tmp/setup.sh; exit `$rc" | ForEach-Object { "$_" }
if ($LASTEXITCODE -ne 0) { throw "setup failed on the server" }
$ErrorActionPreference = "Stop"
Remove-Item $tgz
$url = if ($Site) { "https://$Site" } else { "http://$HostName" }
Write-Host "==> live at $url"
