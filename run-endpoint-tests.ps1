#!/usr/bin/env pwsh
$baseUrl = "http://localhost:3001"

Write-Host "=== Testing Nynässkolan Matsedel V2 Endpoints ===" -ForegroundColor Cyan

# Test 1: Main page
Write-Host "`n1. Testing main page ($baseUrl/)..."
try {
    $response = Invoke-RestMethod $baseUrl
    if ($response -match '<!DOCTYPE html>') {
        Write-Host "   ✓ Main page loads OK" -ForegroundColor Green
    } else {
        Write-Host "   ✗ Unexpected response" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: /data/data.json
Write-Host "`n2. Testing /data/data.json endpoint..."
try {
    $response = Invoke-RestMethod "$baseUrl/data/data.json"
    if ($response.PSObject.Properties.Name -contains "weeks") {
        Write-Host "   ✓ Menu data loads OK (", ($response.weeks.Count), " weeks)" -ForegroundColor Green
    } else {
        Write-Host "   ✗ Unexpected response structure" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: /api/weather
Write-Host "`n3. Testing /api/weather endpoint..."
try {
    $response = Invoke-RestMethod "$baseUrl/api/weather"
    if ($response.PSObject.Properties.Name -contains "current") {
        Write-Host "   ✓ Weather data loads OK (", ($response.daily.time.Count), " days)" -ForegroundColor Green
    } else {
        Write-Host "   ✗ Unexpected response structure" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 4: /styles.css
Write-Host "`n4. Testing /styles.css..."
try {
    $response = Invoke-RestMethod "$baseUrl/styles.css"
    if ($response.Length -gt 10) {
        Write-Host "   ✓ Stylesheet loads OK (", ($response.Length), " bytes)" -ForegroundColor Green
    } else {
        Write-Host "   ✗ Unexpected response" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 5: /app.js
Write-Host "`n5. Testing /app.js..."
try {
    $response = Invoke-RestMethod "$baseUrl/app.js"
    if ($response.Length -gt 100) {
        Write-Host "   ✓ App JavaScript loads OK (", ($response.Length), " bytes)" -ForegroundColor Green
    } else {
        Write-Host "   ✗ Unexpected response" -ForegroundColor Red
    }
} catch {
    Write-Host "   ✗ Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== Endpoint Tests Complete ===" -ForegroundColor Cyan
