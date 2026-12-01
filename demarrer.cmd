@echo off
cd /d "%~dp0"
if not exist .env (
  powershell -NoProfile -Command "$ErrorActionPreference='Stop'; function Secret { $b=New-Object byte[] 32; $g=[Security.Cryptography.RandomNumberGenerator]::Create(); try {$g.GetBytes($b)} finally {$g.Dispose()}; [BitConverter]::ToString($b).Replace('-','').ToLowerInvariant() }; @('POSTGRES_PASSWORD='+(Secret);'JWT_SECRET='+(Secret);'PUBLIC_ORIGIN=http://localhost:8080';'DEMO_ADMIN_PASSWORD='+(Secret);'DEMO_CLIENT_PASSWORD='+(Secret)) | Set-Content -LiteralPath .env -Encoding ASCII"
  if errorlevel 1 exit /b 1
)
docker compose up --build -d --wait
if errorlevel 1 exit /b 1
if /i "%~1"=="demo" (
  docker compose exec -T api npm run seed
  if errorlevel 1 exit /b 1
  echo Demo admin: admin@example.test
  echo Password: DEMO_ADMIN_PASSWORD in .env
)
echo MAI Tourisme: http://localhost:8080