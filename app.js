(() => {
  "use strict";

  const IS_TAURI = window.location.protocol === "tauri:" || window.location.hostname === "tauri.localhost";
  const MENU_URL = IS_TAURI
    ? "https://kallekalsong.github.io/Nynasskolan-Matsedel-V2/data/menu.json"
    : "./data/menu.json";
  const MENU_FALLBACK_URL = "./data/menu.json";
  const WEATHER_URL = "https://api.open-meteo.com/v1/forecast?latitude=60.6745&longitude=17.1417&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FStockholm&forecast_days=5";
  const BUS_TIMES = [
    ["Måndag", "15:40"], ["Tisdag", "15:40"], ["Onsdag", "15:10"],
    ["Torsdag", "15:20"], ["Fredag", "15:20"]
  ];
  // Tillfällig avvikelse för tisdagen 22 december 2026.
  const BUS_OVERRIDES = { "2026-12-22": "11:30" };
  const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const busTimeForDate = (date, weekday) => BUS_OVERRIDES[dateKey(date)] || BUS_TIMES[weekday - 1][1];
  // Läsårsdatum för Gävle kommuns grundskolor. Nynässkolan 7–9 följer kommunens datum.
  // Intervallens slutdatum ingår. Lokala studiedagar utöver kommunens gemensamma datum
  // publiceras inte här eftersom de beslutas av skolans rektor.
  const SCHOOL_EVENTS = [
    { date: "2026-12-22", title: "Skoldagen slutar 11:20", type: "early-dismissal" },
    { start: "2026-12-23", end: "2027-01-06", title: "Jullov", type: "holiday" },
    { date: "2027-01-07", title: "Studiedag – Nynässkolan (vårterminen börjar)", type: "study" },
    { date: "2027-01-08", title: "Studiedag – Nynässkolan", type: "study" },
    { date: "2027-01-11", title: "Skolstart efter studiedagar", type: "term" },
    { start: "2027-03-01", end: "2027-03-05", title: "Sportlov", type: "holiday" },
    { start: "2027-03-30", end: "2027-04-02", title: "Påsklov", type: "holiday" },
    { date: "2027-05-07", title: "Lovdag – klämdag", type: "day-off" },
    { date: "2027-06-08", title: "Vårterminen slutar", type: "term" },
    { start: "2027-06-09", end: "2027-08-17", title: "Sommarlov", type: "holiday" },
    { date: "2027-08-18", title: "Höstterminen börjar", type: "term" },
    { date: "2027-11-01", end: "2027-11-02", title: "Studiedagar", type: "study" },
    { start: "2027-11-03", end: "2027-11-05", title: "Höstlov", type: "holiday" },
    { date: "2027-12-22", title: "Höstterminen slutar", type: "term" },
    { start: "2027-12-23", end: "2028-01-09", title: "Jullov", type: "holiday" },
    { date: "2028-01-10", title: "Vårterminen börjar", type: "term" },
    { start: "2028-02-28", end: "2028-03-03", title: "Sportlov", type: "holiday" },
    { start: "2028-04-10", end: "2028-04-13", title: "Påsklov", type: "holiday" },
    { date: "2028-05-26", title: "Lovdag – klämdag", type: "day-off" },
    { date: "2028-06-08", title: "Vårterminen slutar", type: "term" },
    { start: "2028-06-09", end: "2028-08-17", title: "Sommarlov", type: "holiday" }
  ];
  const MONTHS = new Intl.DateTimeFormat("sv-SE", { month: "long", year: "numeric" });
  const WEEKDAY = new Intl.DateTimeFormat("sv-SE", { weekday: "long" });
  const SHORT_WEEKDAY = new Intl.DateTimeFormat("sv-SE", { weekday: "short" });
  const state = { weeks: [], selectedWeek: 0, calendarDate: new Date(), weatherBusy: false, installPrompt: null };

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
    const sharedWeek = location.hash.match(/(?:^#|&)week=(\d{4})-W(\d{2})/);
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
      const todayKey = new Date().toLocaleDateString("sv-SE");
      const isToday = day.date === todayKey;
      card.className = isToday ? "day-card is-today" : "day-card";
      const header = document.createElement("div");
      header.className = "day-card-header";
      const dayName = document.createElement("h3");
      dayName.textContent = WEEKDAY.format(date).replace(/^./, (c) => c.toLocaleUpperCase("sv-SE"));
      const dayDate = document.createElement("time");
      dayDate.dateTime = day.date;
      dayDate.textContent = date.toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
      header.append(dayName, dayDate);
      if (isToday) {
        const todayBadge = document.createElement("span");
        todayBadge.className = "today-badge";
        todayBadge.textContent = "IDAG";
        header.append(todayBadge);
      }
      card.append(header);

      const nonTeachingEvent = eventsForDate(day.date).find((event) =>
        ["holiday", "study", "day-off"].includes(event.type));
      if (day.cancelled || nonTeachingEvent) {
        const note = document.createElement("p");
        note.className = "meal-note cancelled";
        note.textContent = nonTeachingEvent
          ? `${nonTeachingEvent.title} – ingen skollunch`
          : "Ingen skollunch";
        card.append(note);
      } else if (Array.isArray(day.meals) && day.meals.length) {
        const list = document.createElement("ul");
        list.className = "meal-list";
        // Klassificera rätterna efter innehållet, inte RSS/API:ets ordning.
        // Skolmaten kan ändra ordningen mellan veckor och uppdateringar.
        const vegetarianHints = [
          "vegetar", "vegansk", "beanflakes", "quorn", "tofu", "sojafärs",
          "sojabön", "linser", "lins-", "sin carne", "minestrone", "bönfärs"
        ];
        const classifiedMeals = day.meals.map((meal, sourceIndex) => {
          const normalizedName = String(meal.name || "").toLocaleLowerCase("sv-SE");
          return {
            meal,
            sourceIndex,
            vegetarian: vegetarianHints.some((hint) => normalizedName.includes(hint))
          };
        });
        const hasVegetarian = classifiedMeals.some((entry) => entry.vegetarian);
        const meals = classifiedMeals.length > 1 && hasVegetarian
          ? classifiedMeals.sort((a, b) => Number(a.vegetarian) - Number(b.vegetarian))
          : classifiedMeals;
        meals.forEach(({ meal, vegetarian }, index) => {
          const item = document.createElement("li");
          item.className = "meal-option";
          const tag = document.createElement("span");
          tag.className = "meal-tag";
          tag.textContent = vegetarian
            ? "Vegetariskt alternativ"
            : index === 0 ? "Dagens rätt" : "Alternativ";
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

  function updateSmartHome() {
    const now = new Date();
    const key = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    const hour = now.getHours();
    const greeting = hour < 5 ? "God natt!"
      : hour < 10 ? "God morgon!"
      : hour < 14 ? "Ha en fin skoldag!"
      : hour < 18 ? "Trevlig eftermiddag!"
      : hour < 22 ? "Trevlig kväll!"
      : "God natt!";
    $("today-title").textContent = greeting;
    $("today-subtitle").textContent = now.toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" });
    const next = SCHOOL_EVENTS.filter((event) => event.type === "holiday" && (event.start || event.date) >= key)
      .sort((a, b) => (a.start || a.date).localeCompare(b.start || b.date))[0];
    if (next) {
      const start = localDate(next.start || next.date);
      const days = Math.max(0, Math.ceil((start - localDate(key)) / 86400000));
      $("countdown-title").textContent = next.title;
      $("countdown-value").textContent = days === 0 ? "Börjar idag!" : days === 1 ? "Imorgon" : days + " dagar kvar";
    }
  }
  function updateBusAlert() {
    const now = new Date();
    const weekday = now.getDay();
    const box = $("bus-alert");
    const grid = $("bus-times");

    // Mark the weekday's departure card, matching the menu's IDAG highlight.
    [...grid.children].forEach((item, index) => {
      const isToday = weekday >= 1 && weekday <= 5 && index === weekday - 1;
      item.classList.toggle("is-today", isToday);
      if (isToday) item.setAttribute("aria-current", "date");
      else item.removeAttribute("aria-current");
    });

    if (weekday === 0 || weekday === 6) {
      box.className = "bus-alert is-quiet";
      $("bus-alert-text").textContent = "Ingen skolbuss idag – se veckans tider.";
      return;
    }
    const time = busTimeForDate(now, weekday);
    const parts = time.split(":").map(Number);
    const departure = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parts[0], parts[1]);
    const mins = Math.round((departure - now) / 60000);
    box.className = "bus-alert";
    $("bus-alert-text").textContent = mins > 30
      ? "Nästa buss " + time + " · " + Math.floor(mins / 60) + " h " + mins % 60 + " min kvar."
      : mins > 15 ? "Bussen går snart – " + time + ", om " + mins + " minuter."
      : mins >= 0 ? "Dags att göra sig redo! Bussen går " + time + "."
      : "Dagens buss (" + time + ") har gått.";
    if (mins <= 30 && mins >= 0) box.classList.add(mins <= 15 ? "is-now" : "is-soon");
  }
  function setupPWA() {
    const button = $("install-app");
    const help = $("install-help");
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    button.hidden = isStandalone;

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      state.installPrompt = event;
      button.hidden = false;
      button.textContent = "＋ Installera app";
    });

    button.addEventListener("click", async () => {
      if (state.installPrompt) {
        state.installPrompt.prompt();
        const choice = await state.installPrompt.userChoice;
        state.installPrompt = null;
        if (choice && choice.outcome === "accepted") button.hidden = true;
        return;
      }
      if (help && typeof help.showModal === "function") help.showModal();
    });

    window.addEventListener("appinstalled", () => {
      state.installPrompt = null;
      button.hidden = true;
    });

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
          .catch((error) => console.warn("PWA:", error));
      });
    }
  }
  const INSTALL_GUIDES = {
    computer: {
      chrome: { title: "Google Chrome", steps: ["Öppna Nynässkolan Matsedel i Chrome.", "Klicka på installationsikonen längst till höger i adressfältet om den visas.", "Välj Installera och bekräfta."], note: "Om ikonen inte syns: öppna ⋮ uppe till höger → Casta, spara och dela → Installera sidan som app (menynamn kan variera)." },
      edge: { title: "Microsoft Edge", steps: ["Öppna sidan i Edge.", "Klicka på appikonen i adressfältet, om den visas.", "Välj Installera och bekräfta. Du kan också hitta appen via ⋯ → Appar → Installera den här webbplatsen som en app."], note: "Efter installationen kan du fästa appen i aktivitetsfältet eller Start-menyn." },
      opera: { title: "Opera", steps: ["Öppna sidan i Opera.", "Öppna Opera-menyn uppe till vänster.", "Leta efter Installera sida som app eller skapa en genväg om alternativet visas."], note: "Opera-versioner kan skilja sig. Om installationsalternativ saknas kan du skapa en genväg via webbläsarens meny." },
      firefox: { title: "Firefox", steps: ["Öppna sidan i Firefox.", "Klicka på menyknappen ☰ uppe till höger.", "Firefox på dator har inte inbyggt stöd för att installera webbplatser som fristående PWA-appar. Välj i stället Skapa genväg om ditt system eller en tilläggsfunktion erbjuder det."], note: "Vill du installera som riktig webbapp på datorn rekommenderar vi Chrome eller Edge." },
      safari: { title: "Safari på Mac", steps: ["Öppna sidan i Safari på macOS Sonoma eller senare.", "Välj Arkiv i menyraden.", "Klicka på Lägg till i Dock… och välj Lägg till."], note: "Funktionen Lägg till i Dock finns i nyare macOS-versioner. På iPhone/iPad använder du i stället Dela → Lägg till på hemskärmen." }
    },
    iphone: {
      safari: { title: "Safari på iPhone / iPad", steps: ["Öppna Nynässkolan Matsedel i Safari.", "Tryck på sidmenyn eller Dela-knappen (fyrkant med pil uppåt).", "Välj Lägg till på hemskärmen i listan. Om valet saknas: rulla längst ned och tryck på Redigera åtgärder.", "Låt Öppna som webbapp vara aktiverat om valet visas och tryck på Lägg till."], note: "Ikonen läggs på hemskärmen. Med Öppna som webbapp öppnas sidan i ett eget appfönster." },
      chrome: { title: "Google Chrome på iPhone / iPad", steps: ["Öppna sidan i Chrome – du behöver inte byta till Safari.", "Tryck på Dela-ikonen till höger om adressfältet.", "Rulla i delningsmenyn och tryck på Lägg till på hemskärmen.", "Kontrollera namnet Nynässkolan Matsedel och tryck på Lägg till."], note: "Om alternativet inte syns: välj Mer i delningsmenyn och leta efter Lägg till på hemskärmen. Om sidan inte erbjuds som webbapp blir ikonen en genväg som öppnas i din standardwebbläsare." },
      firefox: { title: "Firefox på iPhone / iPad", steps: ["Öppna sidan i Firefox.", "Tryck på Dela-ikonen i adressfältet eller verktygsfältet.", "Välj Lägg till på hemskärmen i iPhones delningsmeny.", "Ändra namnet om du vill och tryck på Lägg till uppe till höger."], note: "Du kan göra detta direkt i Firefox – Safari behövs inte. Om valet saknas, öppna Mer eller Redigera åtgärder i delningsmenyn." },
      edge: { title: "Microsoft Edge på iPhone / iPad", steps: ["Öppna sidan i Edge.", "Tryck på menyknappen … i verktygsfältet.", "Välj Dela och sedan Lägg till på hemskärmen i delningsmenyn.", "Bekräfta namnet och tryck på Lägg till."], note: "Menyn kan se lite olika ut mellan Edge-versioner. Leta efter Dela först och därefter Lägg till på hemskärmen." },
      brave: { title: "Brave på iPhone / iPad", steps: ["Öppna sidan i Brave.", "Öppna Brave-menyn och välj Dela (eller tryck på delningsikonen om den visas).", "Välj Lägg till på hemskärmen i iPhones delningsmeny.", "Kontrollera namnet och tryck på Lägg till."], note: "Om valet inte syns direkt: öppna Mer i delningsmenyn. Du behöver inte öppna sidan i Safari." },
      opera: { title: "Opera på iPhone / iPad", steps: ["Öppna sidan i Opera.", "Tryck på Dela-ikonen eller öppna webbläsarens meny och välj Dela.", "Välj Lägg till på hemskärmen i delningsmenyn.", "Kontrollera namnet och tryck på Lägg till."], note: "Placeringen av Dela kan skilja sig mellan Opera-versioner. Leta efter fyrkanten med pil uppåt." },
      other: { title: "Annan webbläsare på iPhone / iPad", steps: ["Öppna Nynässkolan Matsedel i din webbläsare.", "Tryck på Dela-knappen (fyrkant med pil uppåt). Den kan finnas vid adressfältet eller i menyn.", "Välj Lägg till på hemskärmen i listan.", "Bekräfta genom att trycka på Lägg till."], note: "Om alternativet saknas: tryck på Mer eller Redigera åtgärder i delningsmenyn. Funktionen finns i många iPhone-webbläsare, men menyernas namn och placering kan variera." }
    },
    android: {
      chrome: { title: "Google Chrome på Android", steps: ["Öppna Nynässkolan Matsedel i Chrome.", "Tryck på ⋮ uppe till höger.", "Välj Installera app. Om det inte visas väljer du Lägg till på startskärmen.", "Följ bekräftelsen på skärmen och tryck på Installera eller Lägg till."], note: "Chrome kan visa en installationsruta direkt på sidan. Menynamn kan variera lite mellan versioner." },
      samsung: { title: "Samsung Internet", steps: ["Öppna sidan i Samsung Internet.", "Tryck på menyknappen ☰ längst ned.", "Välj Lägg till sida i och sedan Hemskärm (eller Lägg till på startskärmen).", "Bekräfta namn och tryck på Lägg till."], note: "På vissa versioner kan valet ligga under Lägg till sida eller i webbläsarens meny." },
      firefox: { title: "Firefox på Android", steps: ["Öppna sidan i Firefox.", "Tryck på ⋮-menyn.", "Välj Installera eller Lägg till på startskärmen.", "Bekräfta genom att trycka på Lägg till eller Installera."], note: "Firefox kan visa Installera för webbappar som stöds. Om det saknas fungerar Lägg till på startskärmen som genväg." },
      edge: { title: "Microsoft Edge på Android", steps: ["Öppna sidan i Edge.", "Tryck på ⋯-menyn längst ned eller uppe i hörnet.", "Välj Lägg till på telefonen eller Lägg till på startskärmen om alternativet visas.", "Följ instruktionen och bekräfta."], note: "Edge-menyn ändras mellan versioner. Leta efter alternativ som Installera, Lägg till på telefonen eller Lägg till på startskärmen." },
      brave: { title: "Brave på Android", steps: ["Öppna sidan i Brave.", "Tryck på ⋮-menyn uppe till höger.", "Välj Lägg till på startskärmen eller Installera app.", "Bekräfta genom att trycka på Lägg till eller Installera."], note: "Om Brave erbjuder både genväg och installation väljer du Installera app för appkänsla." },
      opera: { title: "Opera på Android", steps: ["Öppna sidan i Opera.", "Öppna Opera-menyn.", "Leta efter Lägg till på startskärmen eller Installera.", "Bekräfta och följ eventuella instruktioner."], note: "Opera-menyer varierar mellan Opera och Opera Mini. Om installationsval saknas kan du använda webbläsarens genvägsfunktion." },
      vivaldi: { title: "Vivaldi på Android", steps: ["Öppna sidan i Vivaldi.", "Tryck på Vivaldi-menyn.", "Välj Lägg till på startskärmen eller Installera app om det visas.", "Bekräfta namnet och tryck på Lägg till."], note: "Alternativet kan ligga i menyns sidåtgärder beroende på version." },
      other: { title: "Annan webbläsare på Android", steps: ["Öppna Nynässkolan Matsedel i din webbläsare.", "Öppna webbläsarens meny eller delningsmeny.", "Välj Installera app, Lägg till på startskärmen eller motsvarande.", "Bekräfta genom att trycka på Installera eller Lägg till."], note: "Alla webbläsare erbjuder inte installation av webbappar. Om alternativet saknas kan du prova webbläsarens Lägg till på startskärmen-funktion." }
    }
  };

  function renderInstallGuide() {
    const device = document.querySelector("[data-device].active")?.dataset.device || "computer";
    const browserSelect = $("install-browser");
    const browserRow = $("install-browser-row");
    const computerOptions = [
      ["chrome", "Google Chrome"], ["edge", "Microsoft Edge"], ["opera", "Opera"], ["firefox", "Firefox"], ["safari", "Safari (Mac)"]
    ];
    const iphoneOptions = [
      ["chrome", "Google Chrome"], ["firefox", "Firefox"], ["edge", "Microsoft Edge"], ["brave", "Brave"], ["opera", "Opera"], ["safari", "Safari"], ["other", "Annan webbläsare"]
    ];
    const androidOptions = [
      ["chrome", "Google Chrome"], ["samsung", "Samsung Internet"], ["firefox", "Firefox"], ["edge", "Microsoft Edge"], ["brave", "Brave"], ["opera", "Opera"], ["vivaldi", "Vivaldi"], ["other", "Annan webbläsare"]
    ];
    const options = device === "iphone" ? iphoneOptions : device === "android" ? androidOptions : computerOptions;
    const previousBrowser = browserSelect.value;
    browserSelect.replaceChildren(...options.map(([value, label]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      return option;
    }));
    browserSelect.value = options.some(([value]) => value === previousBrowser) ? previousBrowser : (device === "iphone" ? "chrome" : "chrome");
    browserRow.hidden = false;
    browserRow.querySelector("label").textContent = device === "iphone" ? "Vilken webbläsare använder du på iPhone?" : device === "android" ? "Vilken webbläsare använder du på Android?" : "Din webbläsare";
    const browser = browserSelect.value;
    const guide = INSTALL_GUIDES[device][browser];
    $("install-guide").replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = guide.title;
    const list = document.createElement("ol");
    list.className = "install-step-list";
    guide.steps.forEach((step, index) => {
      const item = document.createElement("li");
      const number = document.createElement("span");
      number.className = "install-step-number";
      number.textContent = String(index + 1);
      const copy = document.createElement("span");
      copy.textContent = step;
      item.append(number, copy);
      list.append(item);
      if (index < guide.steps.length - 1) {
        const arrow = document.createElement("span");
        arrow.className = "install-step-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "↓";
        list.append(arrow);
      }
    });
    const note = document.createElement("p");
    note.className = "install-note-copy";
    note.textContent = guide.note;
    $("install-guide").append(heading, list, note);
  }

  async function loadMenu() {
    try {
      let response = null;
      let lastError = null;
      const menuSources = IS_TAURI ? [MENU_URL, MENU_FALLBACK_URL] : [MENU_URL];
      for (const source of menuSources) {
        try {
          const candidate = await fetch(source, { cache: "no-store", headers: { Accept: "application/json" } });
          if (!candidate.ok) throw new Error(`HTTP ${candidate.status} from ${source}`);
          response = candidate;
          break;
        } catch (error) {
          lastError = error;
        }
      }
      if (!response) throw lastError || new Error("Ingen menydata kunde hämtas.");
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

  function eventsForDate(key) {
    return SCHOOL_EVENTS.filter((event) => event.date
      ? key === event.date
      : key >= event.start && key <= (event.end || event.start));
  }

  function renderCalendar() {
    const year = state.calendarDate.getFullYear();
    const month = state.calendarDate.getMonth();
    const first = new Date(year, month, 1);
    const offset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    $("calendar-month").textContent = MONTHS.format(first).replace(/^./, (c) => c.toLocaleUpperCase("sv-SE"));
    const grid = $("calendar-grid");
    grid.replaceChildren();
    ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"].forEach((label) => {
      const heading = document.createElement("span");
      heading.className = "calendar-weekday";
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
      const events = eventsForDate(key);
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "calendar-date";
      cell.textContent = String(day);
      cell.setAttribute("aria-label", `${day} ${MONTHS.format(date)}${events.length ? ", " + events.map((event) => event.title).join(", ") : ""}`);
      if (key === todayKey) {
        cell.classList.add("is-today");
        cell.setAttribute("aria-current", "date");
      }
      if (events.length) {
        cell.classList.add("has-event");
        cell.dataset.eventType = events[0].type;
        cell.title = events.map((event) => event.title).join(", ");
      }
      if (date.getDay() === 0 || date.getDay() === 6) cell.classList.add("is-weekend");
      cell.addEventListener("click", () => {
        const detail = $("calendar-selection");
        detail.replaceChildren();
        const heading = document.createElement("strong");
        heading.textContent = date.toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long" });
        detail.append(heading);
        if (events.length) {
          events.forEach((event) => {
            const item = document.createElement("span");
            item.textContent = event.title;
            item.className = `calendar-event-label ${event.type}`;
            detail.append(item);
          });
        } else {
          const note = document.createElement("span");
          note.textContent = "Ingen särskild skoldag noterad.";
          detail.append(note);
        }
      });
      grid.append(cell);
    }
    const upcoming = SCHOOL_EVENTS
      .filter((event) => (event.end || event.date || event.start) >= todayKey)
      .sort((a, b) => (a.start || a.date).localeCompare(b.start || b.date))
      .slice(0, 4);
    const list = $("calendar-upcoming");
    list.replaceChildren();
    upcoming.forEach((event) => {
      const item = document.createElement("div");
      item.className = "upcoming-event";
      const dateLabel = document.createElement("time");
      dateLabel.dateTime = event.start || event.date;
      const endDate = event.end ? localDate(event.end) : null;
      const startDate = localDate(event.start || event.date);
      dateLabel.textContent = endDate
        ? `${startDate.toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}–${endDate.toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}`
        : startDate.toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
      const title = document.createElement("strong");
      title.textContent = event.title;
      item.append(dateLabel, title);
      list.append(item);
    });
    $("previous-month").disabled = year <= 2026 && month === 0;
    $("next-month").disabled = year >= 2028 && month === 7;
  }

  function applySettings() {
    let settings = {};
    try { settings = JSON.parse(localStorage.getItem("nynas-v2-settings") || "{}"); } catch { /* ignore invalid stored settings */ }
    const allowedThemes = ["forest", "ocean", "lavender", "sunset", "rose", "midnight", "vanilla", "matcha", "cherry", "graphite", "sky", "retro", "aurora"];
    const theme = allowedThemes.includes(settings.theme) ? settings.theme : (settings.darkMode ? "midnight" : "forest");
    document.body.dataset.theme = theme;
    document.body.dataset.fontSize = settings.fontSize === "large" ? "large" : "normal";
    $("theme-select").value = theme;
    syncThemeChoices(theme);
    $("font-size").value = settings.fontSize === "large" ? "large" : "normal";
  }

  function syncThemeChoices(theme) {
    document.querySelectorAll("[data-theme-choice]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme));
    });
  }

  function saveSettings() {
    const settings = { theme: $("theme-select").value, fontSize: $("font-size").value };
    document.body.dataset.theme = settings.theme;
    syncThemeChoices(settings.theme);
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
    document.querySelectorAll("[data-device]").forEach((button) => button.addEventListener("click", () => {
      document.querySelectorAll("[data-device]").forEach((tab) => { const active = tab === button; tab.classList.toggle("active", active); tab.setAttribute("aria-pressed", String(active)); });
      renderInstallGuide();
    }));
    $("install-browser").addEventListener("change", renderInstallGuide);
    renderInstallGuide();
    const closeInstallHelp = () => {
      const dialog = $("install-help");
      if (!dialog || !dialog.open) return;
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      // iOS browsers can retain focus/scroll from controls inside a modal.
      // Blur before closing, then restore the document's scroll position.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      dialog.close();
      requestAnimationFrame(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.scrollTo(scrollX, scrollY);
      });
    };
    document.querySelectorAll("[data-close-install]").forEach((button) => button.addEventListener("click", closeInstallHelp));
    $("install-help").addEventListener("click", (event) => { if (event.target === $("install-help")) closeInstallHelp(); });
    $("install-help").addEventListener("close", () => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    $("theme-select").addEventListener("change", saveSettings);
    $("theme-picker").addEventListener("click", (event) => {
      const choice = event.target.closest("[data-theme-choice]");
      if (!choice) return;
      $("theme-select").value = choice.dataset.themeChoice;
      saveSettings();
    });
    $("font-size").addEventListener("change", saveSettings);
    $("reset-settings").addEventListener("click", () => {
      $("theme-select").value = "forest";
      $("font-size").value = "normal";
      saveSettings();
    });
    const closeSettingsDialog = () => {
      const dialog = $("settings-dialog");
      if (!dialog || !dialog.open) return;
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      dialog.close();
      requestAnimationFrame(() => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        window.scrollTo(scrollX, scrollY);
      });
    };
    $("settings-dialog").addEventListener("click", (event) => {
      if (event.target === $("settings-dialog")) closeSettingsDialog();
    });
    $("settings-dialog").addEventListener("close", () => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
  }

  function init() {
    bindEvents();
    applySettings();
    renderCalendar();
    renderBusTimes();
    updateSmartHome(); updateBusAlert(); window.setInterval(updateBusAlert, 30000); window.setInterval(updateSmartHome, 60000); setupPWA();
    loadMenu();
    loadWeather();
  }

  function renderBusTimes() {
    const container = $("bus-times");
    container.replaceChildren();
    const now = new Date();
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7), 12);
    BUS_TIMES.forEach(([day, regularTime], index) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index, 12);
      const time = BUS_OVERRIDES[dateKey(date)] || regularTime;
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
