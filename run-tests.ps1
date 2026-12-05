# Run V2 Verification Tests
# This script runs Playwright tests against the local development server

$ErrorActionPreference = "Stop"
$baseUrl = "http://localhost:3001/"
$screenshotsPath = "C:\Users\Lucas\nynasskolan-matsedel-v2\test-results\screenshots"
$outputPath = "C:\Users\Lucas\nynasskolan-matsedel-v2\test-results\results.json"

Write-Host "=== V2 Verification Test Runner ===" -ForegroundColor Cyan
Write-Host ""

# Check if server is running on port 3001
$serverCheck = Test-NetConnection -ComputerName localhost -Port 3001 -InformationLevel Quiet
if (-not $serverCheck) {
    Write-Host "ERROR: Server not running on port 3001" -ForegroundColor Red
    Write-Host "Please start the server with: node server.js" -ForegroundColor Yellow
    exit 1
}

Write-Host "✓ Server confirmed running on http://localhost:3001/" -ForegroundColor Green
Write-Host ""

# Create output directory if needed
$null = New-Item -ItemType Directory -Force -Path (Split-Path $screenshotsPath)

# Run Playwright tests
Write-Host "Running Playwright tests..." -ForegroundColor Cyan
npx playwright test --project=chromium --headed `
  --trace="verbose" `
  --screenshot="always" `
  --video="off" `
  > $null 2>&1

# Save results
if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "=== TEST RESULTS ===" -ForegroundColor Green
    Write-Host "Check $screenshotsPath for screenshots" -ForegroundColor Cyan
    Write-Host "Check $outputPath for detailed JSON results" -ForegroundColor Cyan
} else {
    Write-Host ""
    Write-Host "=== SOME TESTS FAILED ===" -ForegroundColor Red
    Write-Host "Check test-results/screenshots/ for visual debugging" -ForegroundColor Yellow
    Write-Host "Review the output above for error details" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "=== Next Steps ===" -ForegroundColor Cyan
Write-Host "1. Review screenshots in: $screenshotsPath" -ForegroundColor White
Write-Host "2. Check TEST_RESULTS.md for summary" -ForegroundColor White
Write-Host "3. Run npm run test-watch for interactive mode" -ForegroundColor White
