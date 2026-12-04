/**
 * Nynässkolan Matsedel V2 - Main Application
 * Clean architecture with modular components
 */

// ============================================
// DATA CONSTANTS & CONFIGURATION
// ============================================

const CONFIG = {
    API_URL: 'https://skolmaten.se/api/4/rss/week/nynasskolan?locale=sv',
    WEATHER_URL: 'https://api.open-meteo.com/v1/forecast?latitude=60.67800&longitude=17.13183&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&windspeed_unit=kmh&timezone=Europe%2FStockholm',
    // For local development, use server proxy; for production, parse RSS directly
    MENU_URL: window.location.origin + '/data/data.json', // Fallback to server proxy for V2 architecture
    BUS_TIMES: {
        mandag: '15:40',
        tisdag: '15:40',
        onsdag: '15:10',
        torsdag: '15:20',
        fredag: '15:20'
    },
    HOLIDAYS_2027: [
        { date: '2027-01-07', name: 'Nyårets studiedag' },
        { date: '2027-01-08', name: 'Nyårets studiedag' },
        { date: '2027-01-13', name: 'Trettondede dagens pingst' },
        { date: '2027-01-15', name: 'Fastelagen' },
        { date: '2027-03-16', name: 'Höstlovet' },
        { date: '2027-05-24', name: 'Valborg' },
        { date: '2027-05-30', name: 'Korpenlovet' },
        { date: '2027-06-05', name: 'Pingst' },
        { date: '2027-07-17', name: 'Midsommar' },
        { date: '2027-10-31', name: 'Allhelgonet' }
    ],
    MONTHS: [
        'Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni',
        'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'
    ]
};

// ============================================
// STATE MANAGEMENT
// ============================================

/**
 * Calculate ISO-8601 week number and ISO year for a date
 * According to ISO 8601: weeks start on Monday, week 1 contains the first Thursday
 */
function getCurrentWeekInfo(date = new Date()) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    
    // Find Thursday of the same ISO week (Jan 4 is always in week 1)
    const dayOfWeek = d.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
    let daysToThursday = 4 - dayOfWeek;
    if (daysToThursday < 0) {
        daysToThursday += 7;
    }
    const thursday = new Date(d.getTime() + daysToThursday * 24 * 60 * 60 * 1000);
    
    // ISO year is determined by which year's Jan 4 comes first chronologically
    // First check if Thursday is before Jan 4 of its own calendar year
    const jan4CurrentYear = new Date(thursday.getFullYear(), 0, 4);
    
    let isoYear;
    if (jan4CurrentYear.getTime() <= thursday.getTime()) {
        // Thursday is on or after Jan 4 → ISO year is this calendar year
        isoYear = thursday.getFullYear();
    } else {
        // Thursday is before Jan 4 of its calendar year
        // Check previous year's Jan 4
        const jan4PrevYear = new Date(thursday.getFullYear() - 1, 0, 4);
        if (jan4PrevYear.getTime() <= thursday.getTime()) {
            // Thursday is after or on Jan 4 of previous year → ISO year is previous year
            isoYear = thursday.getFullYear() - 1;
        } else {
            // Edge case: before Jan 4 of both years (W53 boundary)
            isoYear = thursday.getFullYear() - 2;
        }
    }
    
    // Calculate week number: find Monday of the week containing Jan 4 of ISO year
    const jan4Thu = new Date(isoYear, 0, 4);
    let mondayOfWeek1 = new Date(jan4Thu);
    while (mondayOfWeek1.getDay() !== 1) {
        mondayOfWeek1.setDate(mondayOfWeek1.getDate() - 1);
    }
    
    const oneWeek = 7 * 24 * 60 * 60 * 1000;
    let weekNumber = Math.floor((thursday.getTime() - mondayOfWeek1.getTime()) / oneWeek) + 1;
    
    return { year: isoYear, week: weekNumber };
}

/**
 * Get menu data for current week, or handle when no data exists
 */
async function getCurrentMenuData() {
    try {
        const res = await fetch('/data/data.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const data = await res.json();
        
        // Get current week info
        const { year, week } = getCurrentWeekInfo();
        const key = `${year}-W${String(week).padStart(2, '0')}`;
        
        console.log(`Current date: ${new Date().toDateString()}`);
        console.log(`ISO Week: ${key}`);
        
        // Check if this week exists in menu data by searching through available weeks
        // The menu data may use non-standard week numbering, so we need to find the week containing today's date
        const currentDate = new Date();
        console.log(`Current date: ${currentDate.toDateString()}`);
        
        // Find a matching week - prefer exact match, otherwise find the most recent week before current date
        const currentWeekData = data.find(item => {
            const itemStartOfWeek = new Date(item.days?.[0]?.date || '');
            const itemEndOfWeek = new Date(item.days?.[item.days.length - 1]?.date || '');
            
            if (!itemStartOfWeek || !itemEndOfWeek) return false;
            
            // Exact match: current date falls within this week's range
            if (currentDate >= itemStartOfWeek && currentDate <= itemEndOfWeek) {
                console.log(`✓ Found matching week for current date`);
                return true;
            }
            
            // If no exact match, find the most recent week before current date
            if (currentDate > itemEndOfWeek) {
                const lastWeekDate = new Date(item.days[item.days.length - 1]?.date || '');
                console.log(`Checking as previous week - this week ended: ${lastWeekDate.toDateString()}, today is: ${currentDate.toDateString()}`);
                
                // Check if it's the immediate previous week (7 days difference approximately)
                const daysDiff = (currentDate - lastWeekDate) / (1000 * 60 * 60 * 24);
                console.log(`Days difference: ${daysDiff} days`);
                
                // If it's about 7-8 days, this is likely the previous week
                if (daysDiff >= 7 && daysDiff <= 14) {
                    return true;
                }
            }
            
            return false;
        });
        
        if (!currentWeekData) {
            console.warn(`⚠️ No menu data found for current date. Showing latest available week.`);
            console.warn(`  Current date: ${new Date().toDateString()}`);
            console.warn(`  Available weeks:`, 
                data.map(item => `${item.year}-W${item.week} (${item.days?.[0]?.date || ''})`).join(', '));
            
            // Fallback: show the most recent week available (sorted by date)
            const sortedData = [...data].sort((a, b) => {
                const aDate = new Date(a.days?.[0]?.date || '');
                const bDate = new Date(b.days?.[0]?.date || '');
                return bDate - aDate;
            });
            
            console.log(`  Using latest available week: ${sortedData[0]?.year}-W${sortedData[0]?.week}`);
            return sortedData[0];
        }
        
        return currentWeekData;
    } catch (error) {
        console.error('Error fetching menu data:', error.message);
        return null;
    }
}

const appState = {
    currentWeek: getCurrentWeekInfo().week,
    currentYear: getCurrentWeekInfo().year,
    currentDate: new Date(),
    menuData: [],
    weatherData: null,
    settings: {
        darkMode: false,
        fontSize: 'medium', // small, medium, large
        lastWeekSelection: null
    }
};

// ============================================
// DATA LOADING & PARSING
// ============================================

/**
 * Parse RSS XML and extract meal data
 */
function parseRSSFeed(xmlText) {
    const parser = new DOMParser();
    const parsed = parser.parseFromString(xmlText, 'text/xml');
    
    if (parsed.querySelector('rss')) {
        // Extract items from RSS channel
        const items = parsed.querySelectorAll('item');
        const days = [];
        
        items.forEach(item => {
            const title = item.querySelector('title')?.textContent || '';
            const description = item.querySelector('description')?.textContent || '';
            
            if (title && description) {
                // Extract weekday from title (e.g., "Måndag - Vecka 49")
                const dayOfWeekMatch = title.match(/([A-Za-z]+)\s*-/);
                const dayName = dayOfWeekMatch ? dayOfWeekMatch[1] : null;
                
                if (dayName) {
                    // Parse CDATA description, split by <br/>
                    let mealsStr = description.replace(/<!\[CDATA\[|\]\]>/, '').trim();
                    const mealSections = mealsStr.split('<br/>').map(s => s.trim()).filter(Boolean);
                    
                    days.push({
                        dayName: dayName,
                        date: extractDateFromTitle(item.querySelector('pubDate')?.textContent),
                        meals: parseMealSections(mealSections)
                    });
                }
            }
        });
        
        return days;
    }
    
    console.error('Invalid RSS feed structure');
    return [];
}

/**
 * Extract date from pubDate field (optional, use calculated from day name if missing)
 */
function extractDateFromTitle(pubDateString) {
    if (!pubDateString) return '';
    
    try {
        const date = new Date(pubDateString);
        return date.toISOString().split('T')[0];
    } catch {
        return '';
    }
}

/**
 * Parse meal sections from description (each section is a meal type + description)
 */
function parseMealSections(mealSections) {
    const meals = [];
    
    mealSections.forEach((section, index) => {
        // Split by comma and clean up each part
        const parts = section.split(',').map(p => p.trim());
        
        if (parts.length >= 2) {
            const mainMeal = parts[0].replace(/<\/?[^>]+(>|$)/g, '').trim();
            const alternateMeal = parts.slice(1).join(',').replace(/<\/?[^>]+(>|$)/g, '').trim();
            
            meals.push({
                type: 'mat',
                name: `${mainMeal} / ${alternateMeal}`.replace(/\s+/g, ' ').substring(0, 60)
            });
        } else if (parts.length === 1) {
            meals.push({
                type: 'mat',
                name: parts[0].replace(/<\/?[^>]+(>|$)/g, '').trim()
            });
        }
    });
    
    return meals;
}

/**
 * Load menu data - use direct file read for browser/development environments
 */
async function loadMenuData() {
    try {
        console.log('===================');
        console.log('>>> loadMenuData() START ===>>');
        console.error(`appState.currentYear: ${appState.currentYear}`);
        console.error(`appState.currentWeek: ${appState.currentWeek}`);
        
        // Direct file fetch from browser (works in both local dev and production)
        console.log('Fetching menu data from data.json...');
        const response = await fetch('/data/data.json', {
            headers: { 'Accept': 'application/json' }
        });
        
        if (!response.ok) {
            throw new Error(`Fetch failed with status ${response.status}: ${response.statusText}`);
        }
        
        // Parse the JSON menu data from direct fetch response
        let menuData = JSON.parse(await response.text());
        console.error('✓ Successfully loaded menu data from /data/data.json, parsing as:', typeof menuData);
    } catch (fetchError) {
        console.error('✗ Failed to load data.json from server:', fetchError.message);
        console.error('App will show error message to user');
        
        // Show error in UI if data loading fails
        const grid = document.getElementById('menu-grid');
        if (grid) {
            grid.innerHTML = `
                <div class="loading-state">
                    <p>❌ Kunde inte ladda matdata. Kontrollera internetförbindelsen.</p>
                    <p style="font-size: 0.9em; color: var(--c-text-light)">Fel: ${fetchError.message}</p>
                </div>
            `;
        }
        
        throw fetchError; // Re-throw to handle in caller's catch block
    }
    
    console.error('Received menuData structure:', typeof menuData);
        console.error('Has weeks?', !!menuData.weeks);
        console.error('Is array?', Array.isArray(menuData));
        
        if (menuData && menuData.weeks) {
            console.error(`✓ Proxy returned {"weeks": [...]} with ${menuData.weeks.length} weeks`);
            console.log('Sample week 0:', JSON.stringify(menuData.weeks[0], null, 2));
        }
        
        // Handle different response formats
        if (menuData && menuData.weeks) {
            // Server returns {"weeks": [...]} - unwrap it
            console.log('✓ Proxy returned {"weeks": [...]} format, using weeks array');
            appState.menuData = menuData.weeks;
        } else if (Array.isArray(menuData)) {
            // Data is already an array of weeks (direct load or stored format)
            console.log('✓ Menu data is already in array format');
            appState.menuData = menuData;
        } else {
            throw new Error(`Invalid menu data format: ${typeof menuData} - ${JSON.stringify(menuData)}`);
        }
        
        populateWeekSelect();
        
        // Check if loaded weeks include the current week we want to display
        console.log('=== Checking week matching ===');
        
        const availableWeeks = appState.menuData.map(w => {
            const yearKey = w.year || w.year;
            const weekKey = w.week || w.week;
            const formattedKey = `${yearKey}-W${weekKey}`;
            console.log(`  Mapping ${yearKey}/${weekKey} → key: ${formattedKey}`);
            return `${w.year}-${w.week}`;
        });
        
        const currentWeekKey = `${appState.currentYear}-W${appState.currentWeek}`;
        console.log(`Constructed current week key: ${currentWeekKey}`);
        
        console.log('availableWeeks:', availableWeeks);
        const today = new Date();
        console.log(`System date: ${today.toDateString()} (${today.toISOString()})`);
        
        console.log('=== loadMenuData() week matching ===');
        console.log('currentYear:', appState.currentYear);
        console.log('currentWeek:', appState.currentWeek);
        console.log('currentWeekKey:', currentWeekKey);
        console.log('availableWeeks:', availableWeeks);
        
        if (!availableWeeks.includes(currentWeekKey)) {
            console.log(`Current week ${currentWeekKey} not found in menu data by key. Available:`, availableWeeks);
            
            // Try to find the week that contains today's date (more robust approach)
            const today = new Date();
            
            console.log('=== DATE-RANGE MATCHING DEBUG ===');
            console.log('appState.menuData:', appState.menuData);
            
            const bestMatch = appState.menuData.find(w => {
                const dates = w.days || w.dates;
                
                console.log(`\n--- Checking ${w.year}-W${w.week} ---`);
                console.log(`  w.days:`, w.days);
                console.log(`  w.dates:`, w.dates);
                console.log(`  dates (from days||dates):`, dates);
                
                if (!dates || dates.length === 0) {
                    console.log(`  Skipped: no dates array`);
                    return false;
                }
                
                // Use the first date in this week's data as a proxy for week start
                const firstDateObj = dates[0];
                console.log(`  First date object:`, firstDateObj);
                console.log(`  First date.date value:`, firstDateObj.date);
                
                try {
                    const weekStart = new Date(firstDateObj.date);
                    const weekEnd = new Date(dates[dates.length - 1].date);
                    
                    console.log(`  Parsed week range: [${weekStart.toISOString()} to ${weekEnd.toISOString()}]`);
                    console.log(`  vs today (${today.toISOString()})): date comparison valid`);
                    
                    // Check if today falls within this week's date range
                    const isWithinRange = today >= weekStart && today <= weekEnd;
                    console.log(`  Within range? ${isWithinRange}`);
                    
                    return isWithinRange;
                } catch (e) {
                    console.error(`  Error parsing date from dates[0].date:`, e);
                    return false;
                }
            });
            
            console.log('Best match by date range:', bestMatch ? `${bestMatch.year}-W${bestMatch.week}` : 'null');
            
            if (bestMatch) {
                console.log(`Using best match: ${bestMatch.year}-W${bestMatch.week}`);
                // Populate with matched data and render menu
                appState.menuData = [bestMatch];
                renderMenu();
            } else {
                console.log(`No exact match found by date-range. Available: ${availableWeeks.join(', ')}`);
                
                // Fallback: show the most recent available week (sorted by date)
                const sortedData = appState.menuData.slice().sort((a, b) => {
                    const aDate = new Date(a.days?.[0]?.date || a.days?.[0]?.dates || '');
                    const bDate = new Date(b.days?.[0]?.date || b.days?.[0]?.dates || '');
                    return bDate - aDate;
                });
                
                if (sortedData.length > 0) {
                    console.log(`Using latest available week fallback: ${sortedData[0].year}-W${sortedData[0].week}`);
                    appState.menuData = [sortedData[0]];
                    
                    const grid = document.getElementById('menu-grid');
                    if (grid) {
                        // Clear the grid first before adding message
                        grid.innerHTML = `
                            <p style="font-size: 0.8em; color: var(--c-text-light); margin-top: 1rem; text-align: center;">Visar senaste tillgängliga vecka (Vecka ${sortedData[0].week} ${sortedData[0].year})</p>
                        `;
                        console.log('Added fallback message to grid');
                    }
                } else {
                    console.warn(`No weeks available at all in menu data`);
                    // Clear grid and show error even if no data available
                    const grid = document.getElementById('menu-grid');
                    if (grid) {
                        grid.innerHTML = `
                            <p style="font-size: 0.8em; color: var(--c-text-light); margin-top: 1rem; text-align: center;">Ingen matdata tillgänglig</p>
                        `;
                    }
                }
                
                renderMenu();
            }
        } else {
            console.log(`Current week found! Rendering menu...`);
            renderMenu();
            console.log(`Successfully loaded menu for week ${appState.currentWeek}`);
            console.log('renderMenu() called, waiting for it to complete...');
        }
        
    } catch (error) {
        console.error('Failed to load menu:', error);
        console.error('Error stack:', error.stack);
        showMessage(`Fel vid laddning av meny: ${error.message}`, 'error');
        
        // Fallback message
        const grid = document.getElementById('menu-grid');
        if (grid) {
            console.log('Setting error message in menu-grid element');
            console.log('Grid element exists:', grid);
            grid.innerHTML = `
            <div class="loading-state">
                <p>❌ Kunde inte ladda matdata. Kontrollera internetförbindelsen.</p>
                <p style="font-size: 0.9em; color: var(--c-text-light)">Fel: ${error.message}</p>
            </div>
        `;
            console.log('After setting innerHTML, grid.innerHTML:', grid.innerHTML);
        } else {
            console.error('menu-grid element NOT FOUND!');
            // Fallback to body if grid doesn't exist
            document.body.innerHTML = `
                <div class="loading-state">
                    <p>❌ Kunde inte ladda matdata. Kan inte hitta menu-grid element.</p>
                    <p style="font-size: 0.9em; color: var(--c-text-light)">Kontrollera att HTML och JS laddas korrekt.</p>
                </div>
            `;
        }
    }
}


/**
 * Process and normalize parsed RSS data structure
 */
function processMenuData(parsedDays) {
    if (parsedDays.length === 0) {
        console.warn('No days found in parsed menu data');
        appState.menuData = [];
        return;
    }
    
    // Parse year from first day's date or use current year
    const parseYearFromDays = (days) => {
        if (days.length > 0 && days[0].date) {
            try {
                const date = new Date(days[0].date);
                return isNaN(date.getTime()) ? appState.currentYear : date.getFullYear();
            } catch (e) {
                console.warn('Could not parse date from first day:', days[0].date);
            }
        }
        return appState.currentYear;
    };
    
    appState.menuData = [{
        year: parseYearFromDays(parsedDays),
        week: extractWeekFromUrl(null), // Will parse from RSS items if available
        days: parsedDays.slice(0, 5) // Only process up to 5 days
    }];
    
    populateWeekSelect();
    renderMenu();
}

/**
 * Load data from previous weeks if current week has no data
 */
async function loadPreviousWeeks() {
    const currentYear = appState.currentYear;
    
    try {
        // For now, just reload the same URL since RSS doesn't support week filtering
        const url = CONFIG.API_URL;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            console.warn(`Failed to load RSS: ${response.status}`);
            return;
        }
        
        const xmlText = await response.text();
        const parsedDays = parseRSSFeed(xmlText);
        
        if (parsedDays.length > 0) {
            appState.menuData = [{
                year: currentYear,
                week: extractWeekFromUrl(xmlText), // Parse from RSS items
                days: parsedDays.slice(0, 5)
            }];
            
            populateWeekSelect();
            renderMenu();
        }
    } catch (error) {
        console.error('Error loading previous weeks:', error);
    }
}

// ============================================
// RENDERING FUNCTIONS
// ============================================

/**
 * Populate the week select dropdown with available weeks
 */
function populateWeekSelect() {
    const select = document.getElementById('week-select');
    
    if (!select || appState.menuData.length === 0) return;
    
    // For now, show a simple dropdown with current week and ±3 weeks range
    const currentYear = appState.currentYear;
    const selectedWeek = appState.currentWeek;
    
    select.innerHTML = `[${selectedWeek} - ${currentYear}] - Vecka <span id="week-display">${selectedWeek}</span>`;
}

/**
 * Render the menu grid with current week's meals
 */
function renderMenu() {
    console.log('=== renderMenu() called ===');
    const grid = document.getElementById('menu-grid');
    
    if (!grid) {
        console.error('renderMenu(): menu-grid element NOT FOUND!');
        return;
    }
    
    console.log('renderMenu(): grid element found, appState.menuData.length:', appState.menuData ? appState.menuData.length : 'null');
    
    if (appState.menuData && appState.menuData.length === 0) {
        showMessage('Meny laddar...', 'loading');
        return;
    }

    // Find matching week data (first item in array is current)
    const weekData = appState.menuData[0];
    const days = weekData.days || [];
    
    if (!days || days.length === 0) {
        grid.innerHTML = '<p class="empty-menu">Ingen matdata för denna vecka.</p>';
        return;
    }

    // Map weekday names to their positions
    const DAYS_MAP = {
        'Måndag': 0,
        'Tisdag': 1,
        'Onsdag': 2,
        'Torsdag': 3,
        'Fredag': 4
    };
    
    // Generate HTML for each day
    grid.innerHTML = days.map((day, index) => {
        const dayNameMap = ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag'];
        const dayName = dayNameMap[index] || day.dayName;
        const dateStr = formatDateForDisplay(day.date);
        
        return `
            <div class="menu-day-card">
                <div class="day-header">
                    <div class="day-number">${dateStr}</div>
                    <div class="day-name">${dayName}</div>
                </div>
                ${generateMeals(day.meals, index)}
            </div>
        `;
    }).join('');

    // Render bus times
    renderBusTimes();
}

/**
 * Format date string for display (handle various formats)
 */
function formatDateForDisplay(dateStr) {
    if (!dateStr) {
        // Generate dates based on current week
        const today = new Date();
        const firstDayOfWeek = new Date(today);
        
        // Move back to Monday of the current/previous week
        const dayIndex = today.getDay() - 1; // 0=Sunday, convert to Mon=0
        if (dayIndex === 0) dayIndex = 6; // Sunday -> Saturday for Swedish week
        firstDayOfWeek.setDate(today.getDate() - dayIndex);
        
        return `Vecka ${appState.currentWeek}: Veckodag ${['Måndag','Tisdag','Onsdag','Torsdag','Fredag'][index] || ''}`;
    }
    
    try {
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
            return date.toLocaleDateString('sv-SE', { day: 'numeric' });
        }
    } catch (e) {
        console.warn('Could not parse date:', dateStr, e);
    }
    
    return '?';
}

/**
 * Generate HTML for meal items
 */
function generateMeals(meals, dayIndex) {
    let sections;
    let mealType = 'mat';
    
    // Handle object format from menu.json (with weekday keys)
    if (typeof meals === 'object' && !Array.isArray(meals)) {
        const mealData = meals;
        // Check if this day has a valid meal (not null or empty string)
        if (!mealData || mealData.portionText === null || mealData.portionText === '') {
            return '<div class="empty-meal">—</div>';
        }
        
        // Object format: portionText is the meal description, mealType comes from menu.json
        sections = [mealData.portionText];
        mealType = mealData.mealType || 'mat';
        console.log('generateMeals(): Object format - meals:', JSON.stringify(meals));
    } else if (!meals || (Array.isArray(meals) && meals.length === 0)) {
        // Empty/null meals or empty array
        return '<div class="empty-meal">—</div>';
    } else {
        // Legacy string format: meals is a string with <br/> separators
        sections = String(meals).split('<br/>').map(s => s.trim()).filter(Boolean);
        console.log('generateMeals(): Legacy string format - meals:', meals);
        mealType = 'mat'; // Default for legacy format
    }
    
    if (!sections) {
        console.error('generateMeals(): sections is undefined after processing!');
        return '<div class="empty-meal">—</div>';
    }
    
    console.log('generateMeals(): Processing', sections.length, 'meal(s) for dayIndex', dayIndex);
    
    return sections.map((section, mealIndex) => {
        // Parse meal into main + alternate (if exists)
        const parts = section.split(' / ');
        const mainMeal = parts[0] || section;
        const alternate = parts[1] || '';
        
        const mealId = `meal-${dayIndex}-${mealIndex}`;
        
        let emoji = '🍽️';
        if (mealType === 'salat' || section.toLowerCase().includes('sallad')) {
            emoji = '🥗';
        } else if (section.toLowerCase().includes('glass') || section.toLowerCase().includes('dryck')) {
            emoji = '🍹';
        } else if (section.toLowerCase().includes('glass') || section.toLowerCase().includes('kräm')) {
            emoji = '🍨';
        }
        
        const fullText = alternate ? `${mainMeal} / ${alternate}` : mainMeal;
        
        return `
            <div class="meal-item" id="${mealId}" role="article">
                <span class="meal-name">${emoji} ${cleanText(fullText)}</span>
            </div>
        `;
    }).join('');
}

/**
 * Clean HTML tags and extra whitespace from text
 */
function cleanText(text) {
    return text
        .replace(/<\/?[^>]+(>|$)/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 60); // Truncate long names
}

/**
 * Render bus times section
 */
function renderBusTimes() {
    const container = document.getElementById('bus-times');
    if (!container) return;
    
    const dayNames = ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag'];
    const times = CONFIG.BUS_TIMES;
    
    container.innerHTML = dayNames.map((day, index) => `
        <div class="bus-time-item">
            <div class="bus-day">${day}</div>
            <div class="bus-time">${times[day.toLowerCase()] || '—'}</div>
        </div>
    `).join('');
}

// ============================================
// WEATHER COMPONENT
// ============================================

/**
 * Fetch and render weather data from server proxy endpoint (or fallback)
 */
async function fetchWeather() {
    try {
        console.log('Loading weather from server proxy...');
        
        // Try server proxy endpoint first (for local development)
        const response = await fetch('/api/weather');
        
        if (!response.ok) {
            throw new Error(`Proxy failed: ${response.status}`);
        }
        
        const data = await response.json();
        appState.weatherData = data;
        
        renderWeather(data);
    } catch (error) {
        console.error('Weather proxy fetch error:', error);
        // Fallback to direct API if proxy fails
        try {
            console.log('Falling back to direct weather API...');
            const response = await fetch(CONFIG.WEATHER_URL, { 
                headers: { 'Accept': 'application/json' }
            });
            
            if (!response.ok) throw new Error(`Direct API failed: ${response.status}`);
            
            const data = await response.json();
            appState.weatherData = data;
            renderWeather(data);
        } catch (fallbackError) {
            console.error('Direct weather API also failed:', fallbackError);
            document.getElementById('weather-content').innerHTML = `
                <div class="error-message">Kunde inte hämta väderdata. Kontrollera din internetförbindelse.</div>
            `;
        }
    }
}

/**
 * Render weather information
 */
function renderWeather(data) {
    const current = data.current;
    const daily = data.daily || { time: [], temperature_2m_max: [], temperature_2m_min: [] };
    
    const todayIndex = new Date().toLocaleDateString('sv-SE', { weekday: 'long' })
        .split('(')[0].replace(/\([^)]*\)/g, '')
        .match(/(?:Måndag|Tisdag|Onsdag|Torsdag|Fredag|Måndag|måndag|onsdag|torsdag|fredag)/)?.[0] || '';
    
    const weatherCodes = {
        0: '🌤️', 1: '☀️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️',
        51: '🌦️', 53: '🌦️', 55: '🌦️', 61: '🌧️', 63: '🌧️', 65: '🌧️',
        71: '❄️', 73: '❄️', 75: '❄️', 80: '🌦️', 81: '🌦️', 82: '⛈️'
    };
    
    const icon = weatherCodes[current.weather_code] || '🌤️';
    const temp = current.temperature_2m || '?';
    const wind = data.current_windspeed?.toFixed(0) || 0;
    const description = translateWeatherCode(current.weather_code);
    
    document.getElementById('weather-content').innerHTML = `
        <div class="weather-icon">${icon}</div>
        <div class="temperature-display">${temp}°C</div>
        <div class="weather-details">
            <span>${description || ''}</span>
            <span style="display:inline-block;margin:0 8px;">${wind} km/h vind</span>
            ${daily.time?.[0] ? `<span style="font-size:0.9em;color:var(--c-text-light)">+${(daily.temperature_2m_max[0] || temp + 5)}° / ${(daily.temperature_2m_min[0] || temp - 5)}°</span>` : ''}
        </div>
    `;
}

/**
 * Translate weather code to description
 */
function translateWeatherCode(code) {
    const descriptions = {
        0: 'Klar himmel', 1: 'Väderskimmer', 2: 'Delvis molnigt', 3: 'Molnigt', 45: 'Dimmigt',
        48: 'Rikligt dimrigt', 51: 'Lätt duggregn', 53: 'Duggregn', 55: 'Tung daggregn',
        61: 'Lagig regnbyggare', 63: 'Medelregn', 65: 'Starkregn', 71: 'Låg snöning',
        73: 'Medelsnöfall', 75: 'Hetsnöfall', 80: 'Regnskurar', 81: 'Regnskurar', 82: 'Intensivt regn'
    };
    
    return descriptions[code] || null;
}

/**
 * Fetch weather for a specific date (for week navigation)
 */
async function fetchWeatherForDate(dateStr) {
    try {
        // Weather is already cached from the main fetch, use that
        if (appState.weatherData) {
            renderWeather(appState.weatherData);
            return;
        }
        
        console.error('No weather data cached, skipping date-specific fetch');
    } catch (error) {
        console.error('Error in fetchWeatherForDate:', error);
    }
}

// ============================================
// CALENDAR COMPONENT
// ============================================

/**
 * Render the school calendar for current month
 */
function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    if (!grid) return;
    
    const year = appState.currentDate.getFullYear();
    const month = appState.currentDate.getMonth();
    
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    // Adjust for Swedish week starting on Monday
    const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
    
    let html = '';
    
    // Empty cells before month starts
    for (let i = 0; i < startOffset; i++) {
        html += `<div class="calendar-cell"></div>`;
    }
    
    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const holiday = CONFIG.HOLIDAYS_2027.find(h => h.date === dateStr);
        
        html += `
            <div class="calendar-cell ${holiday ? 'calendar-holiday' : ''}">
                <div class="calendar-date">${day}</div>
                ${holiday ? `<div class="calendar-note">${holiday.name}</div>` : ''}
            </div>
        `;
    }
    
    // Fill remaining cells to complete grid
    const totalCells = startOffset + daysInMonth;
    for (let i = 0; i < 42 - totalCells; i++) {
        html += `<div class="calendar-cell"></div>`;
    }
    
    grid.innerHTML = html;
}

/**
 * Navigate calendar months
 */
function navigateCalendar(direction) {
    const newMonth = appState.currentDate.getMonth() + direction;
    appState.currentDate.setMonth(newMonth);
    
    // Reset to first day of month for consistent rendering
    appState.currentDate.setDate(1);
    
    renderCalendar();
}

/**
 * Get month number (0-11) from full name
 */
function monthOfYear(dateName) {
    const months = ['Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni',
        'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'];
    return months.indexOf(dateName) || -1;
}

// ============================================
// SETTINGS & PREFERENCES
// ============================================

/**
 * Initialize settings management
 */
function initSettings() {
    // Load saved settings from localStorage
    const saved = localStorage.getItem('nynasskolan-settings');
    
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            Object.assign(appState.settings, parsed);
            applySettings();
        } catch (e) {
            console.error('Error loading settings:', e);
        }
    }

    // Bind event listeners
    bindSettingsListeners();
}

/**
 * Apply saved settings to UI
 */
function applySettings() {
    const s = appState.settings;
    
    // Dark mode
    if (s.darkMode) {
        document.documentElement.style.colorScheme = 'dark';
    }
    
    // Font size
    updateFontSize(s.fontSize);
    
    // Update UI elements
    document.getElementById('font-size-value').textContent = 
        s.fontSize.charAt(0).toUpperCase() + s.fontSize.slice(1);
}

/**
 * Bind settings event listeners
 */
function bindSettingsListeners() {
    const modal = document.getElementById('settings-modal');
    const resetBtn = document.getElementById('reset-settings');
    
    // Modal open/close handlers would be connected here in production
    // For now, we'll use simple button interactions
    
    resetBtn.addEventListener('click', resetSettings);
}

/**
 * Update font size based on setting
 */
function updateFontSize(size) {
    const root = document.documentElement;
    
    if (size === 'small') {
        root.style.fontSize = '14px';
    } else if (size === 'large') {
        root.style.fontSize = '20px';
    } else {
        // medium - default
        root.style.fontSize = '';
    }
}

/**
 * Reset all settings to defaults
 */
function resetSettings() {
    appState.settings = {
        darkMode: false,
        fontSize: 'medium'
    };
    
    localStorage.removeItem('nynasskolan-settings');
    applySettings();
    
    showMessage('Inställningar återställda', 'info');
}

/**
 * Show message notification
 */
function showMessage(message, type = 'info') {
    // Simple toast-style notification (can be enhanced later)
    console.log(`[${type.toUpperCase()}] ${message}`);
}

// ============================================
// URL & SHARING SUPPORT
// ============================================

/**
 * Update URL hash to reflect current week selection
 */
function updateUrlHash() {
    const weekSelect = document.getElementById('week-select');
    if (weekSelect && appState.menuData.length > 0) {
        const selectedOption = weekSelect.selectedOptions[0]?.value;
        // Can parse this back to reconstruct URL for sharing
    }
}

// ============================================
// INITIALIZATION
// ============================================

/**
 * Initialize the application
 */
async function init() {
    console.log('Nynässkolan Matsedel V2 initializing...');
    
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', onReady);
    } else {
        onReady();
    }
}

/**
 * DOM loaded handler
 */
function onReady() {
    console.log('DOM ready, initializing components...');
    
    // Initialize components
    loadMenuData();
    initSettings();
    fetchWeather();
    renderCalendar();
    
    // Set up event listeners (outside modules pattern for simplicity)
    setupEventListeners();
    
    console.log('Application initialized successfully');
}

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    // Week navigation buttons
    const prevWeekBtn = document.getElementById('prev-week');
    const nextWeekBtn = document.getElementById('next-week');
    const weekSelect = document.getElementById('week-select');
    
    prevWeekBtn?.addEventListener('click', () => changeWeek(-1));
    nextWeekBtn?.addEventListener('click', () => changeWeek(1));
    weekSelect?.addEventListener('change', (e) => {
        const index = e.target.value;
        if (index !== '' && appState.menuData[index]) {
            const data = appState.menuData[index];
            if (data.year && data.week) {
                const [year] = data.year.split('-').find(s => /^\d+$/.test(s)) || [data.year, 0];
                appState.currentYear = parseInt(year);
                const [, weekStr] = data.week.split('W').pop().match(/(\d+)/)?.[0] || ['', ''];
                appState.currentWeek = parseInt(weekStr);
            }
        }
        renderMenu();
        populateWeekSelect(); // Refresh dropdown
    });
    
    // Calendar navigation
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const currentMonthYear = document.getElementById('current-month-year');
    
    if (prevMonthBtn) {
        prevMonthBtn.addEventListener('click', () => navigateCalendar(-1));
        prevMonthBtn.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') navigateCalendar(-1);
        });
    }
    
    if (nextMonthBtn) {
        nextMonthBtn.addEventListener('click', () => navigateCalendar(1));
        nextMonthBtn.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') navigateCalendar(1);
        });
    }
    
    currentMonthYear?.addEventListener('click', () => renderCalendar()); // Refresh calendar
    
    // Weather refresh button
    const refreshBtn = document.getElementById('refresh-weather');
    refreshBtn?.addEventListener('click', fetchWeather);
    
    // Settings modal toggle
    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            const modal = document.getElementById('settings-modal');
            if (modal) modal.showModal();
        });
    }
    
    // Fullscreen button
    const fullscreenBtn = document.getElementById('fullscreen-btn');
    if (fullscreenBtn) {
        fullscreenBtn.addEventListener('click', toggleFullscreen);
    }
    
    // Print button
    const printBtn = document.getElementById('print-menu');
    printBtn?.addEventListener('click', () => window.print());
    
    // Font size slider
    const fontSizeSlider = document.getElementById('font-size-slider');
    if (fontSizeSlider) {
        fontSizeSlider.addEventListener('input', (e) => {
            const value = parseInt(e.target.value);
            const map = { 12: 'small', 14: 'small', 16: 'medium', 18: 'large', 20: 'large' };
            updateFontSize(map[value] || 'medium');
            appState.settings.fontSize = map[value] || 'medium';
        });
    }
}

/**
 * Change week by offset (for navigation buttons)
 */
function changeWeek(offset) {
    // Calculate new week based on current date and offset
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const firstThursday = new Date(startOfMonth);
    
    while (firstThursday.getDay() !== 4) {
        firstThursday.setDate(firstThursday.getDate() + 1);
    }
    
    const weekNumber = Math.round((now - startOfMonth) / (7 * 24 * 60 * 60 * 1000)) + 1;
    const newWeekNumber = weekNumber + offset;
    
    // Update state and reload menu data
    appState.currentWeek = newWeekNumber;
    loadPreviousWeeks(); // Reload with new week
}

/**
 * Toggle fullscreen mode
 */
function toggleFullscreen() {
    if (document.fullscreenElement) {
        document.exitFullscreen();
    } else {
        document.documentElement.requestFullscreen().catch(err => {
            console.error('Fullscreen error:', err);
        });
    }
}

// Start the application
init();

