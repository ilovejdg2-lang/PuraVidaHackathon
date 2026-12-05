# Cursor beforeShellExecution adapter for Windows.
# Same policy as .agents/hooks/deny-stderr-devnull.sh: refuse discarding streams.
$ErrorActionPreference = 'Stop'
$raw = [Console]::In.ReadToEnd()

function Allow {
  Write-Output '{"permission":"allow"}'
  exit 0
}

if ([string]::IsNullOrWhiteSpace($raw)) { Allow }

try {
  $data = $raw | ConvertFrom-Json
} catch {
  Allow
}

$command = [string]$data.command
if ([string]::IsNullOrWhiteSpace($command)) { Allow }

$silenced = $command -match '/dev/null' -or $command -match '>\s*&1' -or $command -match '2>\s*&1'
if ($silenced) {
  $msg = 'Blocked: discarding stdout/stderr is forbidden. Keep the command output visible.'
  $payload = @{ permission = 'deny'; user_message = $msg; agent_message = $msg } | ConvertTo-Json -Compress
  Write-Output $payload
  exit 0
}

Allow
