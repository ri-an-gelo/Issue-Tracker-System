# Starts the local MySQL 8.4 server for the Issue Tracker System.
# Run in PowerShell: .\database\start-mysql.ps1

$mysqlBin = "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe"
$dataDir = "$env:LOCALAPPDATA\IssueTrackerMySQL\data"

if (-not (Test-Path $mysqlBin)) {
    Write-Error "MySQL 8.4 was not found at $mysqlBin"
    exit 1
}

if (-not (Test-Path $dataDir)) {
    Write-Host "Initializing MySQL data directory at $dataDir..."
    New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
    & $mysqlBin --initialize-insecure --datadir="$dataDir" --console
}

Write-Host "Starting MySQL 8.4 on 127.0.0.1:3306 (keep this window open)..."
& $mysqlBin --datadir="$dataDir" --bind-address=127.0.0.1 --port=3306 --console
