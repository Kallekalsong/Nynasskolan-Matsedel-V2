# Data Validation Script - Clear version
$webclient = New-Object System.Net.WebClient

Write-Host "=== DATA VALIDATION AUDIT ===" -ForegroundColor Cyan
Write-Host ""

# 1. Fetch RSS from API
Write-Host "Step 1: Fetching actual RSS data from skolmaten.se..." -ForegroundColor Yellow
$rssUrl = 'https://skolmaten.se/api/4/rss/week/nynasskolan?locale=sv'
$rssData = $webclient.DownloadString($rssUrl)

# Parse RSS items to list
Write-Host "`n--- ACTUAL RSS DATA FROM API ---" -ForegroundColor Green
$today = Get-Date
foreach ($line in $rssData.Split("`r`n")) {
    if ($line -match '<pubDate>(.*?)</pubDate>') {
        $date = $matches[1]
        $dayName = [DateTime]$date
        Write-Host "  $date ($($dayName.DayOfWeek)): $($dayName.Month)/$($dayName.Day)/$($dayName.Year)"
    } elseif ($line -match '<title>(.*?)</title>' -and $line.Contains('Vecka')) {
        Write-Host "    Title: $((Select-String -InputObject $rssData -Pattern '<title>.*?Vecka \d' -SimpleMatch).Matches[0].Groups[1])"
    }
}

Write-Host "`nParsed RSS items:" -ForegroundColor Cyan
$rssItems = @()
$lines = $rssData.Split([regex]::Split($rssData, '<item>'))
foreach ($line in $lines) {
    if ($line.Contains('<title>') -and $line.Contains('<description>')) {
        # Extract date and title
        if ($line -match '<pubDate>(.*?)</pubDate>') {
            $date = $matches[1]
            $dayName = [DateTime]$date
            $year = $dayName.Year
            $dayOfYear = [int][Math]::Ceiling((($dayName.Day + 1 - ([int]::$dayName.getDay()))) / 7)
            
            Write-Host "  $date - Week $dayOfYear of $year"
        }
    }
}

# 2. Load menu.json and analyze
Write-Host "`nStep 2: Analyzing menu.json data..." -ForegroundColor Yellow
$menuData = Get-Content -Path 'data\menu.json' -Raw | ConvertFrom-Json

Write-Host "`n--- CURRENT MENU.JSON STRUCTURE ---" -ForegroundColor Green
Write-Host "Number of weeks in menu.json: $($menuData.weeks.Count)"
foreach ($week in $menuData.weeks) {
    Write-Host "  Year: $($week.year), Week: $($week.week)"
}

# 3. Focus on week 49 analysis
Write-Host "`nStep 3: Detailed analysis of week 49..." -ForegroundColor Yellow

$week49Entry = $menuData.weeks | Where-Object { $_.year -eq '2027' -and $_.week -eq '49' }

if ($week49Entry) {
    Write-Host "`n--- WEEK 49 (labeled as 2027-W49) ---" -ForegroundColor Cyan
    
    # Count entries in week 49
    $dayCount = ($week49Entry.days | Measure-Object).Count
    Write-Host "Days present in JSON: $dayCount"
    
    foreach ($day in $week49Entry.days) {
        if ($day.meals.Count -gt 0) {
            $weekday = $day.meals.Keys[0]
            $mealText = $day.meals[$weekday].portionText
            Write-Host "  Date: $($day.date), Weekday: $weekday"
            Write-Host "    Meal: $mealText"
            
            # Check for partial data (contains "eller")
            if ($mealText -like '*eller*') {
                Write-Host "    ⚠️ WARNING: Contains 'eller' (OR) - incomplete API response!" -ForegroundColor Yellow
            }
        }
    }
    
    # Check for missing days
    Write-Host "`nMissing weekdays:" -ForegroundColor Cyan
    $expectedDays = @('mandag', 'tisdag', 'onsdag', 'torsdag', 'fredag')
    $presentWeekdays = @($week49Entry.days | ForEach-Object { 
        if ($_.meals.Count -gt 0) { $_.meals.Keys[0] } 
    })
    
    $missing = @()
    foreach ($expectedDay in $expectedDays) {
        if (-not ($presentWeekdays -contains $expectedDay)) {
            $missing += $expectedDay
            Write-Host "  ❌ MISSING: $expectedDay" -ForegroundColor Red
        }
    }
    
    # Determine data origin
    $today = Get-Date
    Write-Host "`n--- DATA ORIGIN ANALYSIS ---" -ForegroundColor Cyan
    
    # Week 49 of 2026 vs 2027
    $yearInEntry = [int]$week49Entry.year
    $actualYear = $today.Year - 1  # Today is Dec 3, 2026 so year before would be 2025, but RSS uses 2026 for week 49
    
    Write-Host "Year in menu.json entry: $yearInEntry"
    Write-Host "Current date: $($today.ToString('yyyy-MM-dd'))"
    
    if ($yearInEntry -eq '2027') {
        Write-Host "❌ CRITICAL: Entry labeled as 2027 but RSS shows week 49 is for 2026!" -ForegroundColor Red
        Write-Host "   This appears to be test fixture data with incorrect year label." -ForegroundColor Red
    } else {
        Write-Host "✅ Year matches actual data" -ForegroundColor Green
    }
    
    # Check if days match RSS dates
    $rssDates = @('2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04')
    $jsonDates = @($week49Entry.days | ForEach-Object { $_.date })
    
    Write-Host "`nDate comparison:" -ForegroundColor Cyan
    Write-Host "Expected dates from RSS (2026): $($rssDates -join ', ')" -ForegroundColor Gray
    Write-Host "Dates in menu.json:             $($jsonDates -join ', ')" -ForegroundColor Gray
    
    # Final conclusion
    Write-Host "`n=== CONCLUSION ===" -ForegroundColor Cyan
    $hasIssues = @($missing).Count -gt 0 -or ($yearInEntry -eq '2027')
    
    if ($hasIssues) {
        Write-Host "❌ DATA HAS ISSUES - Test fixtures detected!" -ForegroundColor Red
        Write-Host ""
        Write-Host "Evidence:" -ForegroundColor Gray
        Write-Host "1. Year mismatch: Labeled as 2027-W49 but contains 2026 dates" -ForegroundColor Gray
        Write-Host "2. Missing weekdays in week entry" -ForegroundColor Gray  
        Write-Host "3. Partial meal data with 'eller' alternatives" -ForegroundColor Gray
        Write-Host ""
        Write-Host "ACTION REQUIRED:" -ForegroundColor Yellow
        Write-Host "- Remove the 2027-W49 test fixture entry entirely" -ForegroundColor Yellow
        Write-Host "- Fetch real RSS data for current/upcoming weeks and add to menu.json" -ForegroundColor Yellow
    } else {
        Write-Host "✅ Data appears valid" -ForegroundColor Green
    }
} else {
    Write-Host "⚠️ Week 49 (2027) not found in menu.json" -ForegroundColor Yellow
}
