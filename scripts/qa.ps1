param([switch]$KeepRunning)

$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
$previousTestWebUrl=$env:TEST_WEB_URL
$qaVariableNames=@('POSTGRES_PASSWORD','JWT_SECRET','DEMO_ADMIN_PASSWORD','DEMO_CLIENT_PASSWORD')
$previousQaVariables=@{}

function New-QaSecret([int]$ByteCount) {
 $bytes=New-Object byte[] $ByteCount
 $generator=[Security.Cryptography.RandomNumberGenerator]::Create()
 try {$generator.GetBytes($bytes)} finally {$generator.Dispose()}
 return [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant()
}

foreach($name in $qaVariableNames) {
 $previousQaVariables[$name]=[Environment]::GetEnvironmentVariable($name,'Process')
 if(-not $previousQaVariables[$name]) {
  $byteCount=if($name -eq 'JWT_SECRET'){48}else{24}
  [Environment]::SetEnvironmentVariable($name,(New-QaSecret $byteCount),'Process')
 }
}

function Invoke-QACompose {
 param([string[]]$Arguments)
 & docker compose -f compose.qa.yml @Arguments
 if($LASTEXITCODE -ne 0){throw "Échec de docker compose : $($Arguments -join ' ')"}
}

Push-Location -LiteralPath $projectRoot
try {
 Invoke-QACompose -Arguments @('up','-d','--build')
 Invoke-QACompose -Arguments @('exec','-T','api','npm','run','seed')
 Invoke-QACompose -Arguments @('exec','-T','api','npm','run','test:e2e')
 Push-Location -LiteralPath (Join-Path $projectRoot 'frontend')
 try {
  $env:TEST_WEB_URL='http://localhost:18080'
  & npm.cmd run test:e2e
  if($LASTEXITCODE -ne 0){throw 'Échec des tests HTTP du site'}
 } finally { Pop-Location }
} finally {
 if($null -eq $previousTestWebUrl){Remove-Item Env:TEST_WEB_URL -ErrorAction SilentlyContinue}
 else{$env:TEST_WEB_URL=$previousTestWebUrl}
 try {
  if(-not $KeepRunning){Invoke-QACompose -Arguments @('down','--remove-orphans')}
 } finally {
  foreach($name in $qaVariableNames){[Environment]::SetEnvironmentVariable($name,$previousQaVariables[$name],'Process')}
  Pop-Location
 }
}
