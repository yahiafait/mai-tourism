param([Parameter(Mandatory=$true)][string]$BackupPath)

$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
$composePath=Join-Path $projectRoot 'compose.qa.yml'
$archive=(Resolve-Path -LiteralPath $BackupPath).Path
$containerId=(& docker compose -f $composePath -p mai-tourism-qa ps -q db).Trim()
if($LASTEXITCODE -ne 0 -or -not $containerId){throw 'Le conteneur PostgreSQL QA doit être démarré'}
$restoreDb='mai_restore_'+[Guid]::NewGuid().ToString('N').Substring(0,8)

try {
 & docker cp $archive "${containerId}:/tmp/mai-restore-check.dump"
 if($LASTEXITCODE -ne 0){throw 'Copie de la sauvegarde impossible'}
 & docker exec $containerId pg_restore -l /tmp/mai-restore-check.dump | Out-Null
 if($LASTEXITCODE -ne 0){throw 'Archive PostgreSQL invalide'}
 & docker exec $containerId createdb -U mai $restoreDb
 if($LASTEXITCODE -ne 0){throw 'Création de la base QA de restauration impossible'}
 & docker exec $containerId pg_restore --exit-on-error --no-owner --no-acl -U mai -d $restoreDb /tmp/mai-restore-check.dump
 if($LASTEXITCODE -ne 0){throw 'Restauration QA échouée'}
 $sql='SELECT (SELECT count(*) FROM "User"), (SELECT count(*) FROM "Destination"), (SELECT count(*) FROM "Request");'
 $counts=($sql | & docker exec -i $containerId psql -U mai -d $restoreDb -tA).Trim()
 if($LASTEXITCODE -ne 0 -or $counts -notmatch '^\d+\|\d+\|\d+$'){throw 'Contrôle des tables restaurées échoué'}
 Write-Output "Restauration QA réussie. Comptes | destinations | demandes : $counts"
} finally {
 & docker exec $containerId dropdb -U mai --if-exists $restoreDb | Out-Null
}
