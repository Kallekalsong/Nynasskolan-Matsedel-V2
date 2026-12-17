/**
 * RSS to JSON Generator
 * Fetches official Skolmaten RSS feed and generates structured meal data
 * Can be run periodically via GitHub Actions or locally
 */

const fs = require('fs');
const path = require('path');

// Official RSS feed URL
const RSS_URL = 'https://skolmaten.se/api/4/rss/week/nynasskolan?locale=sv';
const OUTPUT_FILE = path.join(__dirname, 'ssml-meals.json');

/**
 * Parse RSS XML to structured meal data
 */
function parseRSSFeed(xmlContent) {
    // Use regex-based parsing since xmldom has limited DOM API support
    // Extract all items using regular expressions
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let itemMatch;
    const items = [];
    
    while ((itemMatch = itemRegex.exec(xmlContent)) !== null) {
        const itemText = itemMatch[1];
        
        // Extract title using regex
        const titleMatch = itemText.match(/<title>([\s\S]*?)<\/title>/);
        const title = titleMatch ? titleMatch[1].trim() : '';
        
        // Extract description
        const descMatch = itemText.match(/<description>([\s\S]*?)<\/description>/);
        const descriptionRaw = descMatch ? descMatch[1].trim() : '';
        
        // Extract pubDate
        const dateMatch = itemText.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
        const pubDateStr = dateMatch ? dateMatch[1].trim() : '';
        
        // Extract weekday from title pattern: "Måndag - Vecka 49" or similar
        const dayMatch = title.match(/(\w+)-\s*Vecka\s+(\d+)/);
        const weekday = dayMatch 
            ? ['Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag'][parseInt(dayMatch[1]) - 1] 
            : 'Vecka'; // Default if pattern doesn't match
        
        // Strip CDATA markers and split meal options
        let description = descriptionRaw
            .replace(/<!\[CDATA\[/g, '')
            .replace(/\]\]>/g, '')
            .trim();
        
        // Split by "<br/>" delimiter for alternate options
        const options = description.split('<br/>').map(opt => opt.trim()).filter(Boolean);
        
        if (options.length > 0) {
            // Clean up multiple spaces and normalize whitespace in meal text
            const cleanMeal1 = options[0].replace(/  +/g, ' ').trim();
            
            items.push({
                day: weekday,
                week: extractWeekNumber(title),
                date: parseDate(pubDateStr),
                meal1: cleanMeal1,
                meal2: options[1]?.replace(/^,/i, '').replace(/  +/g, ' ').trim() || null,
                note: extractNote(description),
                // Use guid or generate a unique ID
                id: itemText.match(/guid\s*=\s*"([^"]*)"/)?.[1] || `${weekday.toLowerCase()}-${Math.random().toString(36).substr(2, 9)}`
            });
        }
    }
    
    return {
        url: RSS_URL,
        meals: items,
        updatedAt: new Date().toISOString(),
        source: 'Skolmaten'
    };
}

/**
 * Extract week number from title like "Måndag - Vecka 49"
 */
function extractWeekNumber(title) {
    const match = title.match(/Vecka\s*(\d+)/i);
    return match ? parseInt(match[1]) : null;
}

/**
 * Parse ISO date string to YYYY-MM-DD format
 */
function parseDate(dateString) {
    if (!dateString) return null;
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return null;
    
    const offset = date.getTimezoneOffset();
    const adjusted = new Date(date.getTime() - (offset * 60 * 1000));
    return adjusted.toISOString().split('T')[0];
}

/**
 * Extract notes from description like "Ingen servering" or other notes
 */
function extractNote(description) {
    const noteMatch = description.match(/\((Ingen servering|Vecka\s*\d+)/i);
    if (noteMatch) {
        return noteMatch[1];
    }
    // Also try simple pattern matching
    const simpleMatch = description.match(/(Ingen servering|Vecka \d+)/i);
    if (simpleMatch) {
        return simpleMatch[0];
    }
    return null;
}

/**
 * Main execution
 */
async function generateMeals() {
    console.log('📡 Fetching RSS feed from:', RSS_URL);
    
    try {
        // Fetch using Node.js http module with https agent for self-signed certs if needed
        const url = require('url');
        const agent = new (require('https').Agent)({ rejectUnauthorized: false });
        
        const response = await fetchWithTimeout(RSS_URL, 15000);
        
        if (response.status !== 200) {
            throw new Error(`HTTP ${response.status}: ${response.status >= 400 ? response.statusText : ''}`);
        }
        
        const xmlContent = response.body;
        console.log('✅ Received RSS feed (', xmlContent.length, ' bytes)');
        
        // Parse the feed
        const data = parseRSSFeed(xmlContent);
        
        // Write to file with pretty formatting
        const jsonOutput = JSON.stringify(data, null, 2);
        fs.writeFileSync(OUTPUT_FILE, jsonOutput, 'utf8');
        
        console.log('✅ Saved meal data to:', OUTPUT_FILE);
        console.log('📊 Meals for week:', data.meals.map(m => m.week || '?').join(', ') || '(no week number found)');
        
        return { success: true, file: OUTPUT_FILE, meals: data.meals.length };
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        
        // Preserve last valid data if available
        try {
            const existing = fs.existsSync(OUTPUT_FILE) ? JSON.parse(fs.readFileSync(OUTPUT_FILE)) : null;
            
            if (existing && !error.message.includes('404')) {
                console.log('⚠️  Fetch failed, preserving last valid data');
                existing.error = 'Fetch failed at: ' + new Date().toISOString();
                existing.errorCause = error.message;
                fs.writeFileSync(OUTPUT_FILE, JSON.stringify(existing, null, 2));
                return { success: false, error: error.message, preserved: true };
            }
        } catch (e) {
            console.error('❌ Could not preserve data:', e.message);
        }
        
        throw error;
    }
}

// Simple fetch with timeout that works without node-fetch
async function fetchWithTimeout(url, timeout) {
    return new Promise((resolve, reject) => {
        const urlObj = new URL(url);
        let body = '';
        let aborted = false;
        
        const request = require('https').get(url, { agent: new (require('https').Agent)() }, (res) => {
            if (aborted) return;
            
            res.on('data', chunk => { body += chunk; });
            res.on('end', () => {
                if (!aborted) resolve({ status: res.statusCode, headers: res.headers, body });
            });
        });
        
        request.on('error', err => {
            if (!aborted) reject(err);
        });
        
        setTimeout(() => {
            aborted = true;
            request.destroy();
            reject(new Error('Request timed out after ' + timeout + 'ms'));
        }, timeout);
    });
}

// Run the generator
generateMeals()
    .then(result => {
        console.log('\n=== Generation Result ===');
        console.log('Success:', result.success);
        console.log('File:', result.file || null);
        console.log('Meal count:', result.meals || 0);
        process.exit(result.success ? 0 : 1);
    })
    .catch(err => {
        console.error('\nUnhandled error:', err);
        process.exit(1);
    });
