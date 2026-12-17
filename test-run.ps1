# Full Endpoint Test Suite for Nynässkolan Matsedel V2
$baseUrl = "http://localhost:3001"

Write-Host "=== Full Endpoint Tests ===" -ForegroundColor Cyan
Write-Host ""

# Helper: test each endpoint
function Test-Endpoint {
    param(
        [string]$path,
        [string]$name,
        [scriptblock]$validator,
        [int]$expectedSizeMin
    )
    
    try {
        $response = Invoke-RestMethod "$baseUrl$path"
        
        # Validate response if validator provided
        if ($validator) {
            $isValid = & $validator -response $response
        } else {
            $isValid = $true
        }
        
        if ($isValid) {
            Write-Host "  ✓ PASS" -ForegroundColor Green
            return @{Name=$name; Status="PASS"; SizeKB=[math]::Round($response.Length/1KB,1)}
        } else {
            Write-Host "  ✗ FAIL (validator)" -ForegroundColor Red
            return @{Name=$name; Status="FAIL"}
        }
    } catch {
        Write-Host "  ✗ ERROR:", $_.Exception.Message -ForegroundColor Red
        
        if ($_.Exception.Message -match "Connection refused") {
            Write-Host "     → Server not responding on port 3001!" -ForegroundColor DarkYellow
        }
        
        return @{Name=$name; Status="ERROR"}
    }
}

$tests = @()
$passed = 0
$failed = 0
$errors = @()

# Test 1: Main page
Write-Host "`n─".PadRight(45, "─") -ForegroundColor Yellow
Write-Host "Testing: Main page (/" -ForegroundColor White
$result1 = Test-Endpoint -path "/" -name "Main page"
if ($result1.Status -eq "PASS") { 
    $tests += $result1; $passed++ 
} else { 
    $errors += "${name}: $($result1.Status)" 
}

# Test 2: Menu JSON
Write-Host "`n─".PadRight(45, "─") -ForegroundColor Yellow  
Write-Host "Testing: /data/data.json" -ForegroundColor White
try {
    $r = Invoke-RestMethod "$baseUrl/data/data.json"
    $validator = { param($response) $response.PSObject.Properties.Name -contains "weeks" }
    $result2 = Test-Endpoint -path "/data/data.json" -name "Menu JSON" -validator $validator
} catch {
    $result2 = @{Name="Menu JSON"; Status="ERROR"}
}
if ($result2.Status -eq "PASS") { $tests += $result2; $passed++ } elseif ($result2.Status -eq "ERROR") { 
    $errors += "Menu JSON: connection error" 
}

# Test 3: Weather JSON  
Write-Host "`n─".PadRight(45, "─") -ForegroundColor Yellow
Write-Host "Testing: /api/weather" -ForegroundColor White
try {
    $r = Invoke-RestMethod "$baseUrl/api/weather"
    $validator = { param($response) $response.PSObject.Properties.Name -contains "current" }
    $result3 = Test-Endpoint -path "/api/weather" -name "Weather JSON" -validator $validator
} catch {
    $result3 = @{Name="Weather JSON"; Status="ERROR"}
}
if ($result3.Status -eq "PASS") { $tests += $result3; $passed++ } elseif ($result3.Status -eq "ERROR") { 
    $errors += "Weather JSON: connection error" 
}

# Test 4: Styles CSS
Write-Host "`n─".PadRight(45, "─") -ForegroundColor Yellow
Write-Host "Testing: /styles.css" -ForegroundColor White
try {
    $r = Invoke-RestMethod "$baseUrl/styles.css"
    $result4 = Test-Endpoint -path "/styles.css" -name "Styles CSS" -expectedSizeMin 100
} catch {
    $result4 = @{Name="Styles CSS"; Status="ERROR"}
}
if ($result4.Status -eq "PASS") { $tests += $result4; $passed++ } elseif ($result4.Status -eq "ERROR") { 
    $errors += "Styles CSS: connection error" 
}

# Test 5: App JS
Write-Host "`n─".PadRight(45, "─") -ForegroundColor Yellow
Write-Host "Testing: /app.js" -ForegroundColor White
try {
    $r = Invoke-RestMethod "$baseUrl/app.js"
    $result5 = Test-Endpoint -path "/app.js" -name "App JS" -expectedSizeMin 1000
} catch {
    $result5 = @{Name="App JS"; Status="ERROR"}
}
if ($result5.Status -eq "PASS") { $tests += $result5; $passed++ } elseif ($result5.Status -eq "ERROR") { 
    $errors += "App JS: connection error" 
}

# Summary
Write-Host "`n═".PadRight(50, "═") -ForegroundColor Cyan
Write-Host "RESULTS SUMMARY:" -ForegroundColor Cyan
Write-Host "  ✓ Passed: ", [string]::Format("{0:D2}", $passed) -ForegroundColor Green
Write-Host "  ✗ Failed:", [string]::Format("{0:D2}", $failed) -ForegroundColor Red

$total = $passed + $failed + [int]$errors.Count
if ($total -eq 1) { 
    Write-Host "     Total: ", [string]::Format("{0:D2}", $total), "(single test)" -ForegroundColor Gray 
} else { 
    Write-Host "     Total:", [string]::Format("{0:D2}", $total) -ForegroundColor Gray 
}

if ($errors.Count -eq 0 -and $failed -eq 0) {
    Write-Host "`n🎉 ALL TESTS PASSED! 🎉" -ForegroundColor Green
} elseif ($passed -gt 0) {
    Write-Host "`n⚠️ Some tests failed but core endpoints work" -ForegroundColor Yellow
} else {
    Write-Host "`n❌ SOME TESTS FAILED - check server and routes" -ForegroundColor Red
}

# Output detailed results
Write-Host ""
Write-Host "Detailed Results:" -ForegroundColor Cyan
if ($tests.Count -gt 0) {
    $tests | Format-Table Name, Status, @{Label="Size (KB)";Expression={[math]::Round($_.SizeKB,1)}} -AutoSize
} else {
    Write-Host "   No test results available" -ForegroundColor Gray
}

if ($errors.Count -gt 0) {
    Write-Host "" -NoNewline
    Write-Host "Errors:" -ForegroundColor Red -NoNewline
    Write-Host $errors -ForegroundColor DarkRed
}

if ($baseUrl -ne "http://localhost:3001") {
    Write-Host "`nNote: Running tests against non-standard baseUrl. Server must be running on that port." -ForegroundColor DarkYellow
}