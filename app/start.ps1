param(
    [string]$WebOrigin = 'https://baegot-meeting-room.vercel.app',
    [ValidateRange(1, 65535)][int]$Port = 8787
)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'app/server/node_modules/express'))) {
    throw '저장소 루트에서 npm run setup을 먼저 실행하세요.'
}
$oldOrigins = $env:BAEGOT_WEB_ORIGINS
$oldPort = $env:PORT
try {
    $env:BAEGOT_WEB_ORIGINS = $WebOrigin
    $env:PORT = [string]$Port
    Write-Host "허용된 웹 주소: $WebOrigin"
    Write-Host '이 창을 열어 둔 채 배곧회의실 웹 화면에서 연결하세요. 종료: Ctrl+C'
    & node (Join-Path $projectRoot 'app/server/src/index.mjs')
    if ($LASTEXITCODE -ne 0) { throw "로컬 서버가 종료되었습니다 (코드 $LASTEXITCODE)." }
} finally {
    $env:BAEGOT_WEB_ORIGINS = $oldOrigins
    $env:PORT = $oldPort
}
