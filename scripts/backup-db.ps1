param(
 [string]$ComposeFile='compose.qa.yml',
 [string]$Project='mai-tourism-qa',
 [string]$OutputDirectory='backups'
)

$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
$composePath=(Resolve-Path -LiteralPath (Join-Path $projectRoot $ComposeFile)).Path
$outputPath=if([IO.Path]::IsPathRooted($OutputDirectory)){[IO.Path]::GetFullPath($OutputDirectory)}else{[IO.Path]::GetFullPath((Join-Path $projectRoot $OutputDirectory))}
New-Item -ItemType Directory -Path $outputPath -Force | Out-Null
$filename='mai-'+$Project+'-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[Guid]::NewGuid().ToString('N').Substring(0,8)+'.dump'
$destination=Join-Path $outputPath $filename
$containerId=(& docker compose -f $composePath -p $Project ps -q db).Trim()
if($LASTEXITCODE -ne 0 -or -not $containerId){throw 'Conteneur PostgreSQL introuvable pour ce projet Compose'}

& docker exec $containerId pg_dump -U mai -d mai -Fc -f /tmp/mai-backup.dump
if($LASTEXITCODE -ne 0){throw 'Échec de pg_dump'}
& docker exec $containerId pg_restore -l /tmp/mai-backup.dump | Out-Null
if($LASTEXITCODE -ne 0){throw 'Archive PostgreSQL invalide'}
& docker cp "${containerId}:/tmp/mai-backup.dump" $destination
if($LASTEXITCODE -ne 0){throw 'Copie de la sauvegarde impossible'}
$containerHash=((& docker exec $containerId sha256sum /tmp/mai-backup.dump) -split '\s+')[0]
$hostHash=(Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant()
if($containerHash -ne $hostHash){throw 'La somme SHA-256 de la sauvegarde ne correspond pas'}
Write-Output "Sauvegarde vérifiée : $destination"
Write-Output "SHA-256 : $hostHash"
