
$ErrorActionPreference = "Stop"

Write-Host "`nSHADOWBASE INFRASTRUCTURE VERIFICATION`n" -ForegroundColor Cyan

# 1. Check Docker Compose configuration
docker compose config --quiet
if ($LASTEXITCODE -ne 0) {
    throw "Docker Compose configuration failed."
}
Write-Host "[PASS] Docker Compose configuration" -ForegroundColor Green

# 2. Check containers
$containers = @(
    "shadowbase-postgres",
    "shadowbase-kafka",
    "shadowbase-debezium"
)

foreach ($container in $containers) {
    $status = docker inspect -f "{{.State.Status}}" $container 2>$null

    if ($status -ne "running") {
        throw "$container is not running."
    }

    Write-Host "[PASS] $container is running" -ForegroundColor Green
}

# 3. Check PostgreSQL tables
$tableCheck = docker exec shadowbase-postgres psql -U shadowbase -d shadowbase -tAc "SELECT to_regclass('public.customers') IS NOT NULL AND to_regclass('public.orders') IS NOT NULL;"

if ($LASTEXITCODE -ne 0 -or $tableCheck.Trim() -ne "t") {
    throw "PostgreSQL tables are missing."
}
Write-Host "[PASS] PostgreSQL customers and orders tables" -ForegroundColor Green

# 4. Check Kafka topics
$topics = docker exec shadowbase-kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list

if ($LASTEXITCODE -ne 0) {
    throw "Unable to read Kafka topics."
}

foreach ($topic in @("shadowbase.public.customers", "shadowbase.public.orders")) {
    if ($topics -notcontains $topic) {
        throw "Missing Kafka topic: $topic"
    }
    Write-Host "[PASS] Kafka topic: $topic" -ForegroundColor Green
}

# 5. Check Debezium connector
$connector = Invoke-RestMethod -Uri "http://localhost:8083/connectors/shadowbase-postgres-connector/status"

if ($connector.connector.state -ne "RUNNING") {
    throw "Debezium connector is not RUNNING."
}

Write-Host "[PASS] Debezium connector is RUNNING" -ForegroundColor Green

Write-Host "`nAll infrastructure checks completed successfully.`n" -ForegroundColor Green
