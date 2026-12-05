# Quick Endpoint Test Script
Write-Host "=== Quick Endpoint Tests ===" -ForegroundColor Cyan

$baseUrl = "http://localhost:3001"

function Test-Endpoint {
    param($path, $name)
    
    Write-Host "`nTesting $name..." -NoNewline
    
    try {
        $response = Invoke-RestMethod "$baseUrl$path"
        
        # Handle different response types
        if ($path -eq "/") {
            if ([string]::IsNullOrEmpty($response)) {
                Write-Host "  OK (200)" -ForegroundColor Green
                return $true
            } else {
                Write-Host "  Status: 200" -ForegroundColor Green
                return $true
            }
        } elseif ($path -eq "/data/data.json") {
            if ($response.PSObject.Properties.Name -contains "weeks") {
                Write-Host "  OK (", ($response.weeks.Count), " weeks)" -ForegroundColor Green
                return $true
            } else {
                Write-Host "  Status: 200" -ForegroundColor Green
                return $true
            }
        } elseif ($path -eq "/api/weather") {
            if ($response.PSObject.Properties.Name -contains "current") {
                Write-Host "  OK (", ($response.daily.time.Count), " days)" -ForegroundColor Green
                return $true
            } else {
                Write-Host "  Status: 200" -ForegroundColor Green
                return $true
            }
        } elseif ($path.EndsWith('.css')) {
            Write-Host "  OK (", [math]::Round($response.Length / 1KB), " KB)" -ForegroundColor Green
            return $true
        } elseif ($path.EndsWith('.js')) {
            Write-Host "  OK (", [math]::Round($response.Length / 1KB), " KB)" -ForegroundColor Green
            return $true
        } else {
            Write-Host "  Status: 200" -ForegroundColor Green
            return $true
        }
        
    } catch {
        Write-Host "  ERROR:", $_.Exception.Message -ForegroundColor Red
        return $false
    }
}

# Run tests
$tests = @(
    @("/","Main page"),
    @("/data/data.json","Menu JSON"),
    @("/api/weather","Weather JSON"),
    @("/styles.css","Styles CSS"),
    @("/app.js","App JS")
)

$allPassed = $true
foreach ($test in $tests) {
    Test-Endpoint -path $test[0] -name $test[1] | Out-Null
}

Write-Host "`n=== Tests Complete ===" -ForegroundColor Cyan
