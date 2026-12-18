const { test, expect } = require("@playwright/test");

test.beforeEach(async ({ page }) => {
  await page.route("https://api.open-meteo.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        current: { temperature_2m: -2, apparent_temperature: -5, weather_code: 71, wind_speed_10m: 12 },
        daily: {
          time: ["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"],
          weather_code: [71, 3, 0, 61, 2],
          temperature_2m_max: [-1, 0, 2, 1, 3],
          temperature_2m_min: [-6, -4, -2, -3, -1]
        }
      })
    });
  });
});

test("production entry loads menu, styles and script without runtime errors", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  const response = await page.goto("/");
  expect(response.status()).toBe(200);
  await expect(page).toHaveTitle("Nynässkolan – Matsedel");
  await expect(page.locator(".day-card")).toHaveCount(5);
  await expect(page.locator(".meal-option").first()).toContainText("Dagens rätt");
  await expect(page.locator(".meal-option").first()).toContainText("Chili con carne");
  await expect(page.locator(".meal-option").nth(1)).toContainText("Vegetariskt alternativ");
  await expect(page.locator(".meal-option").nth(1)).toContainText("Chili sin carne");
  await expect(page.locator("#menu-status")).toContainText("Meny hämtad");
  expect(pageErrors).toEqual([]);
});

test("Friday main and vegetarian meals are displayed in the correct order", async ({ page }) => {
  await page.goto("/");
  const friday = page.locator(".day-card").filter({ hasText: "Fredag" });
  await expect(friday.locator(".meal-option").nth(0)).toContainText("Dagens rätt");
  await expect(friday.locator(".meal-option").nth(0)).toContainText("Kebabgryta med bulgur");
  await expect(friday.locator(".meal-option").nth(1)).toContainText("Vegetariskt alternativ");
  await expect(friday.locator(".meal-option").nth(1)).toContainText("beanflakes");
});

test("mobile navigation is a floating bottom bar, not a header overlay", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const nav = page.locator(".main-nav");
  await expect(nav).toBeVisible();
  const box = await nav.boundingBox();
  expect(box.y).toBeGreaterThan(600);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
});

test("smart home greeting matches morning, school day, afternoon and evening", async ({ page }) => {
  for (const [timestamp, greeting] of [
    ["2026-12-17T07:30:00+01:00", "God morgon!"],
    ["2026-12-17T11:30:00+01:00", "Ha en fin skoldag!"],
    ["2026-12-17T16:00:00+01:00", "Trevlig eftermiddag!"],
    ["2026-12-17T21:00:00+01:00", "Trevlig kväll!"],
    ["2026-12-17T23:00:00+01:00", "God natt!"]
  ]) {
    await page.clock.setFixedTime(new Date(timestamp));
    await page.goto("/");
    await expect(page.locator("#today-title")).toHaveText(greeting);
  }
});


test("temporary Tuesday bus time applies only on December 22, 2026", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-22T10:00:00+01:00"));
  await page.goto("/");
  await expect(page.locator("#bus-alert-text")).toContainText("Nästa buss 11:30");
  await expect(page.locator("#bus-times .bus-time").nth(1)).toContainText("11:30");
  await page.clock.setFixedTime(new Date("2026-12-23T10:00:00+01:00"));
  await page.reload();
  await expect(page.locator("#bus-alert-text")).toContainText("Nästa buss 15:10");
});

test("Thursday today labels and bus content stay separated on narrow screens", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-17T14:00:00+01:00"));
  for (const width of [320, 360, 375, 390, 430, 768, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const bus = page.locator(".bus-time.is-today");
    await expect(bus).toHaveCount(1);
    const geometry = await bus.evaluate((card) => {
      const day = card.querySelector("span").getBoundingClientRect();
      const time = card.querySelector("strong").getBoundingClientRect();
      const bounds = card.getBoundingClientRect();
      return {
        dayRight: day.right, timeLeft: time.left,
        dayBottom: day.bottom, timeTop: time.top,
        cardTop: bounds.top, cardBottom: bounds.bottom,
        cardLeft: bounds.left, cardRight: bounds.right
      };
    });
    expect(geometry.dayRight).toBeLessThanOrEqual(geometry.timeLeft + 1);
    expect(geometry.timeTop).toBeGreaterThanOrEqual(geometry.cardTop + 25);
    expect(geometry.cardLeft).toBeGreaterThanOrEqual(0);
    expect(geometry.cardRight).toBeLessThanOrEqual(width + 1);
    const todayBadge = page.locator(".day-card.is-today .today-badge");
    await expect(todayBadge).toBeVisible();
  }
});

test("week selector and previous/next controls navigate real data", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#week-select option")).toHaveCount(4);
  await page.locator("#week-select").selectOption("1");
  await expect(page.locator("#menu-updated")).toContainText("Vecka 52");
  await expect(page.locator(".day-card")).toHaveCount(5);
  await page.locator("#previous-week").click();
  await expect(page.locator("#menu-updated")).toContainText("Vecka 51");
  await page.locator("#next-week").click();
  await expect(page.locator("#menu-updated")).toContainText("Vecka 52");
});

test("weather forecast renders current conditions and five days", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".weather-now")).toContainText("-2°");
  await expect(page.locator(".forecast-day")).toHaveCount(5);
  await page.locator("#refresh-weather").click();
  await expect(page.locator(".weather-now")).toBeVisible();
});

test("calendar shows early dismissal at 11:20 on December 22 only", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-18T09:00:00+01:00"));
  await page.goto("/");
  const date = page.getByRole("button", { name: "22 december 2026, Skoldagen slutar 11:20" });
  await expect(date).toBeVisible();
  await date.click();
  await expect(page.locator("#calendar-selection")).toContainText("Skoldagen slutar 11:20");
});

test("calendar marks local study days and hides lunch on school holidays", async ({ page }) => {
  await page.goto("/");
  await page.locator("#next-month").click();
  await expect(page.locator("#calendar-month")).toContainText("Januari 2027");
  const day7 = page.getByRole("button", { name: "7 januari 2027, Studiedag – Nynässkolan (vårterminen börjar)" });
  const day8 = page.getByRole("button", { name: "8 januari 2027, Studiedag – Nynässkolan" });
  await expect(day7).toBeVisible();
  await expect(day8).toBeVisible();
  await day8.click();
  await expect(page.locator("#calendar-selection")).toContainText("Studiedag – Nynässkolan");
  await page.locator("#week-select").selectOption("3");
  for (const date of ["2027-01-04", "2027-01-05", "2027-01-07", "2027-01-08"]) {
    await expect(page.locator(`.day-card:has(time[datetime="${date}"])`)).toContainText("ingen skollunch");
  }
  await page.locator("#week-select").selectOption("2");
  await expect(page.locator('.day-card:has(time[datetime="2026-12-28"])')).toContainText("ingen skollunch");
});

test("settings open, save, persist and reset", async ({ page }) => {
  await page.goto("/");
  await page.locator("#settings-open").click();
  await expect(page.locator("#settings-dialog")).toBeVisible();
  await page.locator("#theme-select").selectOption("midnight");
  await page.locator("#font-size").selectOption("large");
  await expect(page.locator("body")).toHaveAttribute("data-theme", "midnight");
  await expect(page.locator("body")).toHaveAttribute("data-font-size", "large");
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "midnight");
  await expect(page.locator("body")).toHaveAttribute("data-font-size", "large");
  await page.locator("#settings-open").click();
  await page.locator("#reset-settings").click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "forest");
  await expect(page.locator("body")).toHaveAttribute("data-font-size", "normal");
});
test("all thirteen themes change page, hero, panel and card appearance", async ({ page }) => {
  await page.goto("/");
  await page.locator("#settings-open").click();
  const themes = ["forest", "ocean", "lavender", "sunset", "rose", "midnight", "vanilla", "matcha", "cherry", "graphite", "sky", "retro", "aurora"];
  const appearances = [];
  for (const theme of themes) {
    await page.locator("#theme-select").selectOption(theme);
    appearances.push(await page.evaluate(() => ({
      page: getComputedStyle(document.body).getPropertyValue("--page").trim(),
      hero: getComputedStyle(document.querySelector(".hero")).backgroundImage,
      panel: getComputedStyle(document.querySelector(".panel")).backgroundImage,
      card: getComputedStyle(document.querySelector(".day-card")).backgroundImage,
      accent: getComputedStyle(document.body).getPropertyValue("--green-800").trim()
    })));
  }
  expect(new Set(appearances.map(item => item.page)).size).toBe(13);
  expect(new Set(appearances.map(item => item.hero)).size).toBe(13);
  expect(new Set(appearances.map(item => item.accent)).size).toBe(13);
  expect(appearances.every(item => item.panel.includes("linear-gradient") && item.card.includes("linear-gradient"))).toBeTruthy();
});


for (const viewport of [
  { width: 320, height: 720 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1366, height: 900 },
  { width: 1920, height: 1080 }
]) {
  test(`responsive layout has no horizontal overflow at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator(".day-card")).toHaveCount(5);
    const dimensions = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth
    }));
    expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1);
    await expect(page.locator(".brand")).toBeVisible();
    await expect(page.locator("#menu")).toBeVisible();
  });
}

test("print mode hides navigation and secondary panels but keeps menu", async ({ page }) => {
  await page.goto("/");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".site-header")).toBeHidden();
  await expect(page.locator(".menu-panel")).toBeVisible();
  await expect(page.locator(".info-grid")).toBeHidden();
});

test("shared week URL opens the requested week", async ({ page }) => {
  await page.goto("/#week=2026-W52");
  await expect(page.locator("#menu-updated")).toContainText("Vecka 52");
  await expect(page.locator("#week-select")).toHaveValue("1");
});

test("menu data failure shows a readable fallback instead of a blank page", async ({ page }) => {
  await page.route("**/data/menu.json", route => route.fulfill({ status: 503, body: "Unavailable" }));
  await page.goto("/");
  await expect(page.locator(".error-state")).toContainText("Matsedeln kunde inte hämtas");
  await expect(page.locator("#bus-times .bus-time")).toHaveCount(5);
});

test("navigation and settings are keyboard accessible", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Huvudnavigation" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Öppna inställningar" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test("page passes WCAG 2.1 AA automated accessibility checks", async ({ page }) => {
  const AxeBuilder = require("@axe-core/playwright").default;
  await page.goto("/");
  const axe = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  const lightResults = await axe.analyze();
  expect(lightResults.violations).toEqual([]);
  await page.locator("#settings-open").click();
  await page.locator("#theme-select").selectOption("midnight");
  await page.locator("#settings-dialog [value='cancel']").click();
  const darkResults = await axe.analyze();
  expect(darkResults.violations).toEqual([]);
});

test("capture mobile and desktop screenshots for visual review", async ({ page }) => {
  const fs = require("node:fs");
  fs.mkdirSync("test-results/visual-review", { recursive: true });
  for (const viewport of [
    { width: 390, height: 844, name: "mobile-390" },
    { width: 1366, height: 900, name: "desktop-1366" }
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto("/");
    await expect(page.locator(".day-card")).toHaveCount(5);
    await expect(page.locator(".forecast-day")).toHaveCount(5);
    await page.screenshot({
      path: `test-results/visual-review/${viewport.name}.png`,
      fullPage: true
    });
  }
});

test("theme gallery shows thirteen previews and selection is saved", async ({ page }) => {
  await page.goto("/");
  await page.locator("#settings-open").click();
  await expect(page.locator(".theme-choice")).toHaveCount(13);
  const aurora = page.locator('[data-theme-choice="aurora"]');
  await aurora.click();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "aurora");
  await expect(aurora).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-theme", "aurora");
  await page.locator("#settings-open").click();
  await expect(page.locator('[data-theme-choice="aurora"]')).toHaveAttribute("aria-pressed", "true");
});

test("iPhone install guide supports browsers other than Safari", async ({ page }) => {
  await page.goto("/");
  await page.locator("#install-help").evaluate((dialog) => dialog.showModal());
  await page.locator('[data-device="iphone"]').click();
  const browser = page.locator("#install-browser");
  await expect(browser).toBeVisible();
  for (const [value, heading] of [
    ["chrome", "Google Chrome på iPhone / iPad"],
    ["firefox", "Firefox på iPhone / iPad"],
    ["edge", "Microsoft Edge på iPhone / iPad"],
    ["brave", "Brave på iPhone / iPad"],
    ["opera", "Opera på iPhone / iPad"],
    ["safari", "Safari på iPhone / iPad"],
    ["other", "Annan webbläsare på iPhone / iPad"]
  ]) {
    await browser.selectOption(value);
    await expect(page.locator("#install-guide h3")).toHaveText(heading);
    await expect(page.locator("#install-guide .install-step-list li")).toHaveCount(4);
    await expect(page.locator("#install-guide")).toContainText("Lägg till på hemskärmen");
  }
  await expect(page.locator("#install-browser-row label")).toContainText("iPhone");
  await page.locator('[data-device="computer"]').click();
  await expect(browser.locator("option")).toHaveCount(5);
  await expect(page.locator("#install-browser-row")).toBeVisible();
});

test("Android install guide supports multiple browsers", async ({ page }) => {
  await page.goto("/");
  await page.locator("#install-help").evaluate((dialog) => dialog.showModal());
  await page.locator('[data-device="android"]').click();
  const browser = page.locator("#install-browser");
  await expect(browser).toBeVisible();
  for (const [value, heading] of [
    ["chrome", "Google Chrome på Android"],
    ["samsung", "Samsung Internet"],
    ["firefox", "Firefox på Android"],
    ["edge", "Microsoft Edge på Android"],
    ["brave", "Brave på Android"],
    ["opera", "Opera på Android"],
    ["vivaldi", "Vivaldi på Android"],
    ["other", "Annan webbläsare på Android"]
  ]) {
    await browser.selectOption(value);
    await expect(page.locator("#install-guide h3")).toHaveText(heading);
    await expect(page.locator("#install-guide .install-step-list li")).toHaveCount(4);
  }
  await expect(page.locator("#install-browser-row label")).toContainText("Android");
  await page.locator('[data-device="iphone"]').click();
  await expect(browser.locator("option")).toHaveCount(7);
  await page.locator('[data-device="computer"]').click();
  await expect(browser.locator("option")).toHaveCount(5);
});

test("mobile layout has dedicated thumb navigation and compact home cards", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const nav = page.locator(".main-nav");
  await expect(nav).toBeVisible();
  const navStyle = await nav.evaluate(el => {
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return { position: style.position, columns: style.gridTemplateColumns.split(" ").length,
      bottom: rect.bottom, viewport: innerHeight, links: [...el.querySelectorAll("a")].map(a => a.getBoundingClientRect().height) };
  });
  expect(navStyle.position).toBe("fixed");
  expect(navStyle.columns).toBe(4);
  expect(navStyle.bottom).toBeLessThanOrEqual(navStyle.viewport);
  expect(navStyle.links.every(height => height >= 44)).toBeTruthy();
  await expect(page.locator(".smart-card")).toHaveCount(2);
  await expect(page.locator(".day-card.is-today .today-badge")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("Friday main dish is not confused with the beanflakes vegetarian option", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-18T07:00:00+01:00"));
  await page.goto("/");
  const friday = page.locator('.day-card:has(time[datetime="2026-12-18"])');
  await expect(friday.locator(".meal-option").first()).toContainText("Dagens rätt");
  await expect(friday.locator(".meal-option").first()).toContainText("Kebabgryta med bulgur");
  await expect(friday.locator(".meal-option").first()).not.toContainText("beanflakes");
  await expect(friday.locator(".meal-option").nth(1)).toContainText("Vegetariskt alternativ");
  await expect(friday.locator(".meal-option").nth(1)).toContainText("beanflakes");
});
