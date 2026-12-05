/**
 * Simplified enhanced app - direct rendering after module load
 */
import './styles.css';

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', async () => {
    console.log('[APP] DOMContentLoaded fired');
    
    try {
        const server = 'http://localhost:3001';
        
        // Get current ISO week
        const today = new Date();
        const d = new Date(today);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() + 3 - (d.getDay() || 7));
        const yearStart = new Date(d.getFullYear(), 0, 1);
        const weekNum = Math.ceil(((d - yearStart) / 86400000 + 6) / 7);
        
        console.log('[APP] Current date:', today.toLocaleDateString('sv-SE'), '-> Week', weekNum, yearStart.getFullYear());
        
        // Fetch menu data
        const res = await fetch(`${server}/data/data.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        
        const data = await res.json();
        const weeksArray = data.weeks || (Array.isArray(data) ? data : []);
        
        console.log('[APP] Received', weeksArray.length, 'weeks');
        
        // Find matching week with fallback
        let matchedWeek;
        for (const w of weeksArray) {
            if (parseInt(w.year) === yearStart.getFullYear() && parseInt(w.week) === weekNum.toString()) {
                console.log('[APP] Found exact match W', weekNum, 'in', w.year);
                matchedWeek = w;
                break;
            }
        }
        
        // Fallback: use latest available week
        if (!matchedWeek) {
            console.log('[APP] No exact match, using fallback (latest week)...');
            const sorted = [...weeksArray].sort((a, b) => 
                (parseInt(b.year) - parseInt(a.year)) || (parseInt(b.week) - parseInt(a.week))
            );
            matchedWeek = sorted[0];
        }
        
        // Store in localStorage for nav buttons
        localStorage.setItem('currentWeek', matchedWeek.week);
        
        // Render menu
        const grid = document.getElementById('menu-grid');
        if (!grid) {
            console.error('[APP] menu-grid element not found!');
            return;
        }
        
        console.log('[APP] Rendering menu for W', matchedWeek.week, 'of', matchedWeek.year);
        
        if (!matchedWeek || !matchedWeek.days || matchedWeek.days.length === 0) {
            grid.innerHTML = '<p class="empty-state">Inga matdata tillgängliga</p>';
            console.log('[APP] Showing empty state');
            return;
        }
        
        const days = matchedWeek.days;
        
        // Build menu HTML
        let html = '<div class="week-container">' + days.map((day) => {
            const dateObj = new Date(day.date);
            const dateStr = dateObj.toLocaleDateString('sv-SE', { 
                weekday: 'long', 
                day: 'numeric', 
                month: 'long', 
                year: 'numeric' 
            });
            
            const meals = day.meals || {};
            
            // Map Swedish weekdays to our data structure
            const dowLabels = ['mandag', 'tisdag', 'onsdag', 'torsdag', 'fredag'];
            
            return `
                <div class="day-column">
                    <h4>${dateStr}</h4>
                    ${dowLabels.map(dow => {
                        const meal = meals[dow];
                        if (!meal || !meal.mealType) return '';
                        
                        const icons = { mat: '🍽️', salat: '🥗', sup: '🍲', efterrätt: '🍰', porsion: '🥘' };
                        const icon = icons[meal.mealType] || '🍴';
                        
                        return `
                            <div class="meal-item">
                                <span class="meal-day">${dow.toUpperCase()}</span>
                                <span class="meal-type-icon">${icon}</span>
                                <span class="meal-text">${meal.portionText}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        }).join('') + '</div>';
        
        // Navigation buttons
        const prevBtn = `<button id="week-nav-prev" class="nav-btn btn-primary">&larr; F&ouml;rra</button>`;
        const nextBtn = `<button id="week-nav-next" class="nav-btn btn-primary">N&auml;sta &rarr;</button>`;
        
        grid.innerHTML = `
            <div class="week-nav">${prevBtn} ${nextBtn}</div>
            ${html}
            <button id="print-menu" class="btn btn-secondary">Skriv ut veckomeny</button>
        `;
        
        // Event handlers
        const prevEl = document.querySelector('#week-nav-prev');
        if (prevEl) prevEl.onclick = () => location.reload();
        
        const nextEl = document.querySelector('#week-nav-next');
        if (nextEl) nextEl.onclick = () => location.reload();
        
        const printEl = document.querySelector('#print-menu');
        if (printEl) printEl.onclick = window.print;
        
        console.log('[APP] Menu rendered successfully!');
        
    } catch (err) {
        console.error('[APP-ERROR]', err.message);
        console.error('[APP-ERROR] Stack:', err.stack);
        
        const grid = document.getElementById('menu-grid');
        if (grid) {
            grid.innerHTML = `
                <div class="error-state">
                    <p>❌ Fel: ${err.message}</p>
                </div>
            `;
        }
    }
});
