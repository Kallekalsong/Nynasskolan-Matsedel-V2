(() => {
  "use strict";

  const MENU_URL = "./data/menu.json";
  const WEATHER_URL = "https://api.open-meteo.com/v1/forecast?latitude=60.6745&longitude=17.1417&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FStockholm&forecast_days=5";
  const BUS_TIMES = [
    ["Måndag", "15:40"], ["Tisdag", "15:40"], ["Onsdag", "15:10"],
    ["Torsdag", "15:20"], ["Fredag", "15:20"]
  ];
  const SCHOOL_DAYS = {
    "2027-01-07": "Studiedag",
    "2027-01-08": "Studiedag"
  };
  const MONTHS = new Intl.DateTimeFormat("sv-SE", { month: "long", year: "numeric" });
  const WEEKDAY = new Intl.DateTimeFormat("sv-SE", { weekday: "long" });
  const SHORT_WEEKDAY = new Intl.DateTimeFormat("sv-SE", { weekday: "short" });
  const state = { weeks: [], selectedWeek: 0, calendarDate: new Date(), weatherBusy: false };

  const $ = (id) => document.getElementById(id);
  const localDate = (iso) => {
    const [year, month, day] = String(iso).split("-").map(Number);
    return new Date(year, month - 1, day, 12);
  };
  const isoWeek = (date) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day);
    const year = d.getUTCFullYear();
    const start = new Date(Date.UTC(year, 0, 1));
    return { year, week: Math.ceil((((d - start) / 86400000) + 1) / 7) };
  };
  const weekKey = (week) => `${week.year}-W${String(week.week).padStart(2, "0")}`;
  const escapeText = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function setStatus(message, kind = "info") {
    const status = $("menu-status");
    status.textContent = message;
    status.dataset.kind = kind;
  }

  function renderWeekOptions() {
    const select = $("week-select");
    select.replaceChildren();
    state.weeks.forEach((week, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = `Vecka ${week.week}, ${week.year}`;
      select.append(option);
    });
    select.value = String(state.selectedWeek);
    $("previous-week").disabled = state.selectedWeek <= 0;
    $("next-week").disabled = state.selectedWeek >= state.weeks.length - 1;
  }

  function chooseInitialWeek() {
    const current = isoWeek(new Date());
    const sharedWeek = location.hash.match(/(?:^#|&)week=(\\d{4})-W(\\d{2})/);
    if (sharedWeek) {
      const sharedIndex = state.weeks.findIndex((week) =>
        Number(week.year) === Number(sharedWeek[1]) && Number(week.week) === Number(sharedWeek[2])
      );
      if (sharedIndex >= 0) return sharedIndex;
    }
    const exact = state.weeks.findIndex((week) => Number(week.year) === current.year && Number(week.week) === current.week);
    if (exact >= 0) return exact;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const upcoming = state.weeks.findIndex((week) => (week.days || []).some((day) => day.date >= today));
    return upcoming >= 0 ? upcoming : Math.max(0, state.weeks.length - 1);
  }

  function renderMenu() {
    const grid = $("menu-grid");
    const week = state.weeks[state.selectedWeek];
    grid.replaceChildren();
    if (!week || !Array.isArray(week.days) || week.days.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Ingen meny är publicerad för den här veckan ännu.";
      grid.append(empty);
      return;
    }

    week.days.forEach((day) => {
      const date = localDate(day.date);
      const card = document.createElement("article");
      card.className = "day-card";
      const header = document.createElement("div");
      header.className = "day-card-header";
      const dayName = document.createElement("h3");
      dayName.textContent = WEEKDAY.format(date).replace(/^./, (c) => c.toLocaleUpperCase("sv-SE"));
      const dayDate = document.createElement("time");
      dayDate.dateTime = day.date;
      dayDate.textContent = date.toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
      header.append(dayName, dayDate);
      card.append(header);

      if (day.cancelled) {
        const note = document.createElement("p");
        note.className = "meal-note cancelled";
        note.textContent = "Ingen skollunch";
        card.append(note);
      } else if (Array.isArray(day.meals) && day.meals.length) {
        const list = document.createElement("ul");
        list.className = "meal-list";
        day.meals.forEach((meal, index) => {
          const item = document.createElement("li");
          item.className = "meal-option";
          const tag = document.createElement("span");
          tag.className = "meal-tag";
          tag.textContent = index === 0 ? "Dagens rätt" : (index === 1 ? "Alternativ" : "Mer att välja på");
          const name = document.createElement("p");
          name.textContent = meal.name || "Meny saknas";
          item.append(tag, name);
          if (meal.description) {
            const description = document.createElement("small");
            description.textContent = meal.description;
            item.append(description);
          }
          list.append(item);
        });
        card.append(list);
      } else {
        const note = document.createElement("p");
        note.className = "meal-note";
        note.textContent = "Ingen meny publicerad ännu.";
        card.append(note);
      }
      grid.append(card);
    });
    const first = localDate(week.days[0].date);
    const last = localDate(week.days[week.days.length - 1].date);
    $("menu-updated").textContent = `Vecka ${week.week} · ${first.toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}–${last.toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}`;
  }

  async function loadMenu() {
    try {
      const response = await fetch(MENU_URL, { cache: "no-store", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (data.status !== "ok" || data.school !== "Nynässkolan" || !Array.isArray(data.weeks)) {
        throw new Error("Menyfilen innehåller inte giltig menydata för Nynässkolan.");
      }
      state.weeks = data.weeks
        .filter((week) => Number.isInteger(Number(week.year)) && Number.isInteger(Number(week.week)) && Array.isArray(week.days))
        .sort((a, b) => Number(a.year) - Number(b.year) || Number(a.week) - Number(b.week));
      if (!state.weeks.length) throw new Error("Det finns inga publicerade veckor i menyfilen.");
      state.selectedWeek = chooseInitialWeek();
      renderWeekOptions();
      renderMenu();
      const fetched = data.fetchedAt ? new Date(data.fetchedAt) : null;
      const updated = fetched && !Number.isNaN(fetched.getTime())
        ? `Meny hämtad ${fetched.toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" })}.`
        : "Meny hämtad från Skolmaten.";
      setStatus(data.weekFetchWarning ? `${updated} ${data.weekFetchWarning}` : updated, data.weekFetchWarning ? "warning" : "success");
    } catch (error) {
      console.error("Kunde inte läsa matsedeln:", error);
      $("menu-grid").innerHTML = '<div class="empty-state error-state">Matsedeln kunde inte hämtas just nu. Försök igen lite senare.</div>';
      setStatus("Kunde inte uppdatera matsedeln.", "error");
    }
  }

  function changeWeek(direction) {
    const next = state.selectedWeek + direction;
    if (next < 0 || next >= state.weeks.length) return;
    state.selectedWeek = next;
    renderWeekOptions();
    renderMenu();
    const week = state.weeks[next];
    history.replaceState(null, "", `#week=${weekKey(week)}`);
  }

  function weatherDescription(code) {
    if (code === 0) return ["Klart", "☀️"];
    if ([1, 2].includes(code)) return ["Mestadels klart", "🌤️"];
    if (code === 3) return ["Mulet", "☁️"];
    if ([45, 48].includes(code)) return ["Dimma", "🌫️"];
    if ([51, 53, 55, 56, 57].includes(code)) return ["Duggregn", "🌦️"];
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return ["Regn", "🌧️"];
    if ([71, 73, 75, 77, 85, 86].includes(code)) return ["Snö", "❄️"];
    if ([95, 96, 99].includes(code)) return ["Åska", "⛈️"];
    return ["Växlande väder", "🌥️"];
  }

  async function loadWeather() {
    if (state.weatherBusy) return;
    state.weatherBusy = true;
    const button = $("refresh-weather");
    button.disabled = true;
    $("weather-content").innerHTML = '<p class="section-description">Hämtar väderprognos…</p>';
    try {
      const response = await fetch(WEATHER_URL, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data.current || !data.daily || !Array.isArray(data.daily.time)) throw new Error("Ogiltigt vädersvar");
      const [description, icon] = weatherDescription(data.current.weather_code);
      const wrapper = document.createElement("div");
      wrapper.className = "weather-now";
      wrapper.innerHTML = `<span class="weather-icon" aria-hidden="true">${icon}</span><div><strong>${Math.round(data.current.temperature_2m)}°</strong><span>${escapeText(description)} · känns som ${Math.round(data.current.apparent_temperature)}°</span></div><small>Vind ${Math.round(data.current.wind_speed_10m)} km/h</small>`;
      const forecast = document.createElement("div");
      forecast.className = "forecast-grid";
      data.daily.time.forEach((date, index) => {
        const [label, symbol] = weatherDescription(data.daily.weather_code[index]);
        const day = document.createElement("div");
        day.className = "forecast-day";
        const dateLabel = localDate(date).toLocaleDateString("sv-SE", { weekday: "short" });
        day.innerHTML = `<span>${escapeText(dateLabel)}</span><strong aria-hidden="true">${symbol}</strong><span>${Math.round(data.daily.temperature_2m_max[index])}° / ${Math.round(data.daily.temperature_2m_min[index])}°</span><small>${escapeText(label)}</small>`;
        forecast.append(day);
      });
      const content = $("weather-content");
      content.replaceChildren(wrapper, forecast);
    } catch (error) {
      console.warn("Vädret kunde inte hämtas:", error);
      $("weather-content").innerHTML = '<p class="weather-error">Väderprognosen är tillfälligt otillgänglig. Prova att uppdatera om en stund.</p>';
    } finally {
      state.weatherBusy = false;
      button.disabled = false;
    }
  }

  function renderCalendar() {
    const year = state.calendarDate.getFullYear();
    const month = state.calendarDate.getMonth();
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    $("calendar-month").textContent = MONTHS.format(first).replace(/^./, (c) => c.toLocaleUpperCase("sv-SE"));
    const grid = $("calendar-grid");
    grid.replaceChildren();
    ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"].forEach((label) => {
      const heading = document.createElement("span");
      heading.className = "calendar-weekday";
      heading.setAttribute("role", "columnheader");
      heading.textContent = label;
      grid.append(heading);
    });
    for (let blank = 0; blank < offset; blank += 1) {
      const spacer = document.createElement("span");
      spacer.className = "calendar-empty";
      spacer.setAttribute("aria-hidden", "true");
      grid.append(spacer);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const event = SCHOOL_DAYS[key];
      const cell = document.createElement("span");
      cell.className = "calendar-date";
      cell.setAttribute("role", "gridcell");
      cell.textContent = String(day);
      if (date.toDateString() === today.toDateString()) {
        cell.classList.add("is-today");
        cell.setAttribute("aria-current", "date");
      }
      if (event) {
        cell.classList.add("has-event");
        cell.title = event;
        cell.setAttribute("aria-label", `${day} ${MONTHS.format(date)}, ${event}`);
      } else {
        cell.setAttribute("aria-label", `${day} ${MONTHS.format(date)}`);
      }
      if (date.getDay() === 0 || date.getDay() === 6) cell.classList.add("is-weekend");
      grid.append(cell);
    }
  }

  function applySettings() {
    let settings = {};
    try { settings = JSON.parse(localStorage.getItem("nynas-v2-settings") || "{}"); } catch { /* ignore invalid stored settings */ }
    document.body.dataset.theme = settings.darkMode ? "dark" : "light";
    document.body.dataset.fontSize = settings.fontSize === "large" ? "large" : "normal";
    $("dark-mode").checked = Boolean(settings.darkMode);
    $("font-size").value = settings.fontSize === "large" ? "large" : "normal";
  }

  function saveSettings() {
    const settings = { darkMode: $("dark-mode").checked, fontSize: $("font-size").value };
    document.body.dataset.theme = settings.darkMode ? "dark" : "light";
    document.body.dataset.fontSize = settings.fontSize;
    try { localStorage.setItem("nynas-v2-settings", JSON.stringify(settings)); } catch { /* storage may be disabled */ }
  }

  function bindEvents() {
    $("previous-week").addEventListener("click", () => changeWeek(-1));
    $("next-week").addEventListener("click", () => changeWeek(1));
    $("week-select").addEventListener("change", (event) => {
      const index = Number(event.target.value);
      if (Number.isInteger(index) && state.weeks[index]) {
        state.selectedWeek = index;
        renderWeekOptions();
        renderMenu();
        history.replaceState(null, "", `#week=${weekKey(state.weeks[index])}`);
      }
    });
    $("refresh-weather").addEventListener("click", loadWeather);
    $("previous-month").addEventListener("click", () => {
      state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() - 1, 1);
      renderCalendar();
    });
    $("next-month").addEventListener("click", () => {
      state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() + 1, 1);
      renderCalendar();
    });
    $("print-menu").addEventListener("click", () => window.print());
    $("settings-open").addEventListener("click", () => $("settings-dialog").showModal());
    $("dark-mode").addEventListener("change", saveSettings);
    $("font-size").addEventListener("change", saveSettings);
    $("reset-settings").addEventListener("click", () => {
      $("dark-mode").checked = false;
      $("font-size").value = "normal";
      saveSettings();
    });
    $("settings-dialog").addEventListener("click", (event) => {
      if (event.target === $("settings-dialog")) $("settings-dialog").close();
    });
  }

  function init() {
    bindEvents();
    applySettings();
    renderCalendar();
    renderBusTimes();
    loadMenu();
    loadWeather();
  }

  function renderBusTimes() {
    const container = $("bus-times");
    container.replaceChildren();
    BUS_TIMES.forEach(([day, time]) => {
      const item = document.createElement("div");
      item.className = "bus-time";
      const label = document.createElement("span");
      label.textContent = day;
      const value = document.createElement("strong");
      value.textContent = time;
      item.append(label, value);
      container.append(item);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
