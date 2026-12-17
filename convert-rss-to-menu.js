const fs = require('fs');

// Read RSS data and existing menu.json
const rssData = JSON.parse(fs.readFileSync('./ssml-meals.json', 'utf8'));
const existing = JSON.parse(fs.readFileSync('./data/menu.json', 'utf8'));

// Days in Swedish order for mapping weekdays
const dayNames = ['mandag', 'tisdag', 'onsdag', 'torsdag', 'fredag'];
const daysOfWeekShort = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

// Helper to get weekday short from a date (either Date object or string)
function getWeekdayShort(dateStr) {
    const dateObj = new Date(dateStr);
    return dateObj.toLocaleDateString('en-US', { weekday: 'short' });
}

// Process each meal entry
rssData.meals.forEach(meal => {
    // Skip if no valid date
    if (!meal.date) return;
    
    const mealDate = new Date(meal.date);
    
    // Get the day of week (0-6, Sunday=0)
    const dayIndex = daysOfWeekShort.indexOf(getWeekdayShort(meal.date));
    
    if (dayIndex === -1) {
        console.log(`Skipping invalid date for meal: ${meal.date}`);
        return;
    }
    
    // Calculate Monday index (0-4, where Monday=0)
    const monIndex = (dayIndex + 6) % 7;
    const dayKey = dayNames[monIndex];
    
    // Combine meal1 and meal2 properly:
    // If meal1 ends with comma, meal2 is alternative - combine both with ", " separator
    // Otherwise just use meal1
    let portionText = meal.meal1;
    if (meal.meal1.endsWith(',') && meal.meal2) {
        // Remove trailing comma from meal1 and add the alternative
        portionText = meal.meal1.slice(0, -1).trim() + ' eller ' + meal.meal2.trim();
    } else if (meal.meal1 && meal.meal2 && !meal.meal1.includes(' eller')) {
        // Both exist and are different meals (separate dishes)
        portionText = meal.meal1.trim() + ', ' + meal.meal2.trim();
    }
    
    // Determine the meal type based on which meal takes precedence
    const primaryMeal = meal.meal1.endsWith(',') ? meal.meal1.slice(0, -1).trim().toLowerCase() : meal.meal1.toLowerCase();
    const isSallad = ['salat', 'sallad', 'potatisbullar', 'kyltsallad'].some(s => primaryMeal.includes(s));
    
    // Check if this week already exists
    let foundWeek = existing.weeks.find(w => w.year === '2027' && w.week === meal.week.toString());
    
    if (foundWeek) {
        // Find or create the day entry for this Monday index - date is always a string
        let foundDay = foundWeek.days.findIndex(d => daysOfWeekShort.indexOf(getWeekdayShort(d.date)) === dayIndex);
        
        if (foundDay !== -1) {
            // Update existing day's meals only if different
            const existingText = foundWeek.days[foundDay].meals[dayKey]?.portionText || '';
            if (existingText !== portionText) {
                foundWeek.days[foundDay].meals = {
                    [dayKey]: {
                        type: isSallad ? 'salat' : 'porsion',
                        mealType: isSallad ? 'salat' : 'porsion',
                        portionText: portionText
                    }
                };
                console.log(`Updated ${meal.week} - ${dayKey.toUpperCase()}: "${existingText}" -> "${portionText}"`);
            }
        } else {
            // Add new day entry to the week - use string date directly
            foundWeek.days.push({
                date: meal.date,
                meals: {
                    [dayKey]: {
                        type: isSallad ? 'salat' : 'porsion',
                        mealType: isSallad ? 'salat' : 'porsion',
                        portionText: portionText
                    }
                }
            });
            console.log(`Added new day to ${meal.week} - ${dayKey.toUpperCase()}: "${portionText}"`);
        }
    } else {
        // Create new week entry if needed - use string date directly
        existing.weeks.push({
            year: '2027',
            week: meal.week.toString(),
            days: [{
                date: meal.date,
                meals: {
                    [dayKey]: {
                        type: isSallad ? 'salat' : 'porsion',
                        mealType: isSallad ? 'salat' : 'porsion',
                        portionText: portionText
                    }
                }
            }]
        });
        console.log(`Created new week ${meal.week} - ${dayKey.toUpperCase()}: "${portionText}"`);
    }
});

// Write merged data back to menu.json
fs.writeFileSync('./data/menu.json', JSON.stringify(existing, null, 2));
console.log('\n✅ Merged RSS data into menu.json');
console.log(`Total weeks now: ${existing.weeks.length}`);
