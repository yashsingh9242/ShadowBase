
$ErrorActionPreference = "Stop"

Write-Host "`nSHADOWBASE CDC VERIFICATION`n" -ForegroundColor Cyan

# 1. Generate a unique test customer email
$testEmail = "cdc-test-$([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())@shadowbase.local"

# 2. Insert test customer into PostgreSQL
$insertQuery = "INSERT INTO customers (name, email) VALUES ('ShadowBase CDC Test', '$testEmail') RETURNING email;"

$insertResult = docker exec shadowbase-postgres psql -qAt -U shadowbase -d shadowbase -v ON_ERROR_STOP=1 -c $insertQuery

if ($LASTEXITCODE -ne 0 -or $insertResult.Trim() -ne $testEmail) {
    throw "Failed to insert test customer into PostgreSQL."
}

Write-Host "[PASS] Test customer inserted into PostgreSQL" -ForegroundColor Green

# 3. Read CDC events from Kafka
Write-Host "Waiting for Debezium CDC event..." -ForegroundColor Yellow

$events = docker exec shadowbase-kafka sh -c '/opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic shadowbase.public.customers --from-beginning --timeout-ms 20000 2>/dev/null || true'

# 4. Verify the inserted customer appears in Kafka
$matchedEvent = $events | Select-String -SimpleMatch $testEmail

if (-not $matchedEvent) {
    throw "CDC event not found in Kafka for $testEmail"
}

Write-Host "[PASS] PostgreSQL INSERT captured by Debezium" -ForegroundColor Green
Write-Host "[PASS] CDC event verified in Kafka topic" -ForegroundColor Green

Write-Host "`nAll CDC verification checks completed successfully.`n" -ForegroundColor Green
