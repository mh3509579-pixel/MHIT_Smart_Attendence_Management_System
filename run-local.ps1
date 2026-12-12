Set-Location -LiteralPath $PSScriptRoot
$env:PORT = "8000"
Write-Host "Starting MHIT Attendance Management System..."
node "$PSScriptRoot\server.js"
