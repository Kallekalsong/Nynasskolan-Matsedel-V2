// Test the week calculation logic with known dates
console.log('=== Testing Week Calculation Logic ===\n');

const testDates = [
    '2026-11-30',  // Monday, supposedly week 49
    '2026-12-03',  // Today (Thursday)
    '2027-11-08',  // Monday, week 45 of 2027
];

function serverWeek(dateStr) {
    const date = new Date(dateStr);
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return { year: d.getUTCFullYear(), week: weekNo };
}

function frontendWeek(dateStr) {
    const date = new Date(dateStr);
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 3 - (d.getDay() || 7));
    const yearStart = new Date(d.getFullYear(), 0, 1);
    const weekNum = Math.ceil(((d - yearStart) / 86400000 + 6) / 7);
    return { year: d.getFullYear().toString(), week: weekNum.toString() };
}

function getMonday(dateStr) {
    const date = new Date(dateStr);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
}

testDates.forEach(dateStr => {
    console.log(`\nDate: ${dateStr}`);
    console.log('  Server calc:', serverWeek(dateStr));
    console.log('  Frontend calc:', frontendWeek(dateStr));
    console.log('  Monday of week:', getMonday(dateStr).toISOString().slice(0, 10));
});

console.log('\n=== Menu Data Analysis ===');
const menuData = [
    { year: 2027, week: 45, date: '2027-11-08' },
    { year: 2027, week: 46, date: '2027-11-13' },
    { year: 2026, week: 49, date: '2026-11-30' },
];

menuData.forEach(item => {
    console.log(`Menu item: W${item.week} of ${item.year}`);
    const calculated = serverWeek(item.date);
    console.log(`  Date ${item.date} calculates to: Week ${calculated.week} of ${calculated.year}`);
    console.log(`  Match? ${parseInt(calculated.week) === parseInt(item.week) && parseInt(calculated.year) === parseInt(item.year)}`);
});
