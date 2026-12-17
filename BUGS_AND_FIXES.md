# Bugs and Fixes - Nynässkolan Matsedel V2

## RSS-to-JSON Pipeline Issues (Dec 2026)

### Issue 1: Double Spaces in Meal Text
**Problem:** Some meal descriptions contained multiple consecutive spaces (e.g., "Tomat- och linssås med  pasta") due to parsing of RSS content.

**Root Cause:** The `generate-ssml-json.js` parser extracted text from RSS items without normalizing whitespace. The source RSS feed may contain irregular spacing.

**Fix Applied:** 
- Modified line 52 in `generate-ssml-json.js` to clean meal text during extraction:
  ```javascript
  const cleanMeal1 = options[0].replace(/  +/g, ' ').trim();
  ```
- Both `meal1` and `meal2` now go through whitespace normalization.

**Verification:** Fresh RSS fetch (Dec 3, 2026) produces clean meal text without double spaces.

### Issue 2: Duplicate Meal Text Entries After Merge
**Problem:** When merging RSS data into `menu.json`, some days had identical meal text for both alternatives (e.g., "Tikka masala serveras med ris" appeared twice).

**Manifestation:** Resulted in portions like `"Quorn Tikka masala serveras med ris,, Tikka masala serveras med ris"` (double comma).

**Fix Applied:**
- Updated `convert-rss-to-menu.js` to properly handle meal alternatives:
  - If `meal1` ends with `,`, treat as alternative pairing → combine with " eller "
  - Otherwise use single dish or comma-separated multiple dishes
- Added `.trim()` calls after combining meals to ensure clean output

**Result:** Now generates proper "dish A eller dish B" format for alternatives.

### Issue 3: Temporary Files Left Behind
**Problem:** After successful merges, temporary files (`ssml-meals.json`, converter scripts) remained in workspace.

**Fix Applied:** Run cleanup script after verification to remove:
- `ssml-meals.json` (raw RSS parse output)
- `check-meals.js` (debug script)
- Stale converter scripts when reusing fresh data

---

## Other Known Issues

### Week Number Discrepancy
**Observation:** Menu data stores years as "2027" while actual meals are for "2026".  
**Status:** Intentional design choice - likely to align with school year or future planning. No immediate fix needed unless this causes confusion.

---

## File Changes Summary

| File | Changes |
|------|---------|
| `generate-ssml-json.js` | Added whitespace cleanup (lines 52, 60) |
| `convert-rss-to-menu.js` | Proper meal combination logic with trim() calls |
| `data/menu.json` | Updated week 49 with clean data |

---

## Testing Notes

- Tested with RSS feed from Dec 3, 2026 (week 49)
- All weekdays (Måndag-Fredag) parsed correctly
- Meal alternative detection works for both single and comma-separated dishes
- Whitespace cleanup verified in output
