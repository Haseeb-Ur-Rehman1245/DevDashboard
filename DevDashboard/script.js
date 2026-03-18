

const STORAGE_KEYS = {
  theme: "devdashboard-theme",
  githubUsername: "devdashboard-github-username",
  city: "devdashboard-city",
  bookmarks: "devdashboard-bookmarks",
  widgetOrder: "devdashboard-widget-order",
  widgetSizes: "devdashboard-widget-sizes",
  timerState: "devdashboard-timer-state",
  tasks: "devdashboard-tasks",
  notes: "devdashboard-notes"
};

const DEFAULTS = {
  githubUsername: "octocat",
  city: "London",
  timerMinutes: 25,
  bookmarks: [
    { name: "GitHub", url: "https://github.com" },
    { name: "MDN Docs", url: "https://developer.mozilla.org" },
    { name: "Stack Overflow", url: "https://stackoverflow.com" }
  ],
  tasks: []
};

const SEARCH_INDEX = [
  { title: "MDN Web Docs", subtitle: "HTML, CSS, JS documentation", url: "https://developer.mozilla.org/" },
  { title: "JavaScript Array methods", subtitle: "MDN arrays reference", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array" },
  { title: "CSS Grid", subtitle: "MDN CSS grid layout", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout" },
  { title: "Flexbox", subtitle: "MDN flexbox guide", url: "https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout/Flexbox" },
  { title: "Fetch API", subtitle: "MDN fetch reference", url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API" },
  { title: "GitHub Docs", subtitle: "Official GitHub documentation", url: "https://docs.github.com/" },
  { title: "Open Meteo", subtitle: "Weather API docs", url: "https://open-meteo.com/" },
  { title: "npm", subtitle: "Node package manager", url: "https://www.npmjs.com/" },
  { title: "Vite", subtitle: "Frontend tooling", url: "https://vitejs.dev/" },
  { title: "React Docs", subtitle: "Official React docs", url: "https://react.dev/" },
  { title: "Tailwind CSS", subtitle: "Utility-first CSS framework", url: "https://tailwindcss.com/" },
  { title: "Open Terminal", subtitle: "Command: terminal", url: "https://www.google.com/search?q=terminal+commands" },
  { title: "Git Cheat Sheet", subtitle: "Useful git commands", url: "https://training.github.com/downloads/github-git-cheat-sheet/" },
  { title: "Can I use", subtitle: "Browser support", url: "https://caniuse.com/" }
];

const githubContent = document.getElementById("githubContent");
const contributionContent = document.getElementById("contributionContent");
const weatherContent = document.getElementById("weatherContent");
const quoteContent = document.getElementById("quoteContent");
const currentDate = document.getElementById("currentDate");

const githubUsernameInput = document.getElementById("githubUsername");
const cityInput = document.getElementById("cityInput");
const saveGithubBtn = document.getElementById("saveGithubBtn");
const saveCityBtn = document.getElementById("saveCityBtn");

const themeToggle = document.getElementById("themeToggle");
const exportConfigBtn = document.getElementById("exportConfigBtn");
const importConfigInput = document.getElementById("importConfigInput");
const installBtn = document.getElementById("installBtn");

const timerDisplay = document.getElementById("timerDisplay");
const startTimerBtn = document.getElementById("startTimerBtn");
const pauseTimerBtn = document.getElementById("pauseTimerBtn");
const resetTimerBtn = document.getElementById("resetTimerBtn");
const presetBtns = document.querySelectorAll(".preset-btn");

const bookmarkForm = document.getElementById("bookmarkForm");
const bookmarkNameInput = document.getElementById("bookmarkName");
const bookmarkURLInput = document.getElementById("bookmarkURL");
const bookmarkList = document.getElementById("bookmarkList");

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const notesArea = document.getElementById("notesArea");

const commandSearch = document.getElementById("commandSearch");
const searchResults = document.getElementById("searchResults");

const dashboardGrid = document.getElementById("dashboardGrid");
const sizeControls = document.querySelectorAll(".size-select");

let bookmarks = JSON.parse(localStorage.getItem(STORAGE_KEYS.bookmarks)) || DEFAULTS.bookmarks;
let tasks = JSON.parse(localStorage.getItem(STORAGE_KEYS.tasks)) || DEFAULTS.tasks;
let currentTheme = localStorage.getItem(STORAGE_KEYS.theme) || "dark";
let deferredPrompt = null;
let selectedSearchIndex = -1;

let timer = {
  duration: DEFAULTS.timerMinutes * 60,
  remaining: DEFAULTS.timerMinutes * 60,
  intervalId: null,
  isRunning: false,
  endTime: null
};

document.addEventListener("DOMContentLoaded", () => {
  initializeTheme();
  initializeInputs();
  updateCurrentDate();
  loadGitHubStats();
  loadContributionGraph();
  loadWeather();
  loadQuote();
  initializeBookmarks();
  initializeTasks();
  initializeNotes();
  initializeTimer();
  initializeDragAndDrop();
  applySavedWidgetOrder();
  applySavedWidgetSizes();
  registerEventListeners();
  registerKeyboardShortcuts();
  registerPWA();
});

function registerEventListeners() {
  saveGithubBtn.addEventListener("click", () => {
    const username = githubUsernameInput.value.trim() || DEFAULTS.githubUsername;
    localStorage.setItem(STORAGE_KEYS.githubUsername, username);
    loadGitHubStats();
    loadContributionGraph();
  });

  saveCityBtn.addEventListener("click", () => {
    const city = cityInput.value.trim() || DEFAULTS.city;
    localStorage.setItem(STORAGE_KEYS.city, city);
    loadWeather();
  });

  themeToggle.addEventListener("click", toggleTheme);
  exportConfigBtn.addEventListener("click", exportConfig);
  importConfigInput.addEventListener("change", importConfig);

  bookmarkForm.addEventListener("submit", handleAddBookmark);
  taskForm.addEventListener("submit", handleAddTask);
  notesArea.addEventListener("input", persistNotes);

  startTimerBtn.addEventListener("click", startTimer);
  pauseTimerBtn.addEventListener("click", pauseTimer);
  resetTimerBtn.addEventListener("click", resetTimer);

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const minutes = Number(btn.dataset.minutes);
      setTimerDuration(minutes);
    });
  });

  sizeControls.forEach((select) => {
    select.addEventListener("change", (event) => {
      const widgetKey = event.target.dataset.sizeControl;
      const size = event.target.value;
      const widget = document.querySelector(`[data-widget="${widgetKey}"]`);
      if (!widget) return;
      widget.dataset.size = size;
      saveWidgetSizes();
    });
  });

  commandSearch.addEventListener("input", handleSearchInput);
  commandSearch.addEventListener("keydown", handleSearchNavigation);
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".search-shell")) {
      searchResults.classList.remove("show");
    }
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.classList.add("hidden");
  });
}

function updateCurrentDate() {
  const now = new Date();
  currentDate.textContent = now.toLocaleString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function initializeTheme() {
  if (currentTheme === "light") {
    document.body.classList.add("light-theme");
  } else {
    document.body.classList.remove("light-theme");
  }
}

function toggleTheme() {
  document.body.classList.toggle("light-theme");
  currentTheme = document.body.classList.contains("light-theme") ? "light" : "dark";
  localStorage.setItem(STORAGE_KEYS.theme, currentTheme);
}

function initializeInputs() {
  githubUsernameInput.value = localStorage.getItem(STORAGE_KEYS.githubUsername) || DEFAULTS.githubUsername;
  cityInput.value = localStorage.getItem(STORAGE_KEYS.city) || DEFAULTS.city;
}

async function loadGitHubStats() {
  const username = localStorage.getItem(STORAGE_KEYS.githubUsername) || DEFAULTS.githubUsername;
  githubContent.innerHTML = `<div class="loading-state">Fetching GitHub profile...</div>`;

  try {
    const response = await fetch(`https://api.github.com/users/${username}`);
    if (!response.ok) throw new Error("GitHub user not found.");
    const data = await response.json();

    githubContent.innerHTML = `
      <div class="profile-card">
        <img src="${data.avatar_url}" alt="${data.login} avatar" />
        <div class="profile-info">
          <h4>${data.name || data.login}</h4>
          <p>@${data.login}</p>
          <p>${data.bio || "No bio available."}</p>
        </div>
      </div>
      <div class="stats-grid">
        <div class="stat-box">
          <span>Repos</span>
          <strong>${data.public_repos}</strong>
        </div>
        <div class="stat-box">
          <span>Followers</span>
          <strong>${data.followers}</strong>
        </div>
        <div class="stat-box">
          <span>Following</span>
          <strong>${data.following}</strong>
        </div>
      </div>
    `;
  } catch (error) {
    githubContent.innerHTML = `<div class="error-state">Unable to load GitHub stats.</div>`;
  }
}

async function loadContributionGraph() {
  const username = localStorage.getItem(STORAGE_KEYS.githubUsername) || DEFAULTS.githubUsername;
  contributionContent.innerHTML = `<div class="loading-state">Loading contributions...</div>`;

  try {
    const response = await fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`);
    if (!response.ok) throw new Error("Contribution data unavailable.");
    const data = await response.json();
    const days = data.contributions || [];

    const recent = days.slice(-180);
    const total = recent.reduce((sum, day) => sum + (day.count || 0), 0);

    const cells = recent
      .map((day) => {
        let level = 0;
        if (day.count >= 1) level = 1;
        if (day.count >= 3) level = 2;
        if (day.count >= 6) level = 3;
        if (day.count >= 10) level = 4;
        return `<div class="contrib-cell level-${level}" title="${day.date}: ${day.count} contributions"></div>`;
      })
      .join("");

    contributionContent.innerHTML = `
      <div class="contrib-wrap">
        <div class="contrib-meta">${total} contributions in the last ${recent.length} tracked days</div>
        <div class="contrib-grid">${cells}</div>
        <div class="contrib-legend">
          <div>0</div>
          <div>1+</div>
          <div>3+</div>
          <div>6+</div>
          <div>10+</div>
        </div>
      </div>
    `;
  } catch (error) {
    contributionContent.innerHTML = `<div class="error-state">Unable to load contribution graph.</div>`;
  }
}

async function loadWeather() {
  const city = localStorage.getItem(STORAGE_KEYS.city) || DEFAULTS.city;
  weatherContent.innerHTML = `<div class="loading-state">Fetching weather...</div>`;

  try {
    const geoResponse = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
    );
    const geoData = await geoResponse.json();

    if (!geoData.results || !geoData.results.length) {
      throw new Error("City not found.");
    }

    const location = geoData.results[0];
    const { latitude, longitude, name, country } = location;

    const weatherResponse = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m,relative_humidity_2m,weather_code&timezone=auto`
    );
    const weatherData = await weatherResponse.json();
    const current = weatherData.current;

    weatherContent.innerHTML = `
      <p class="weather-location">${name}, ${country}</p>
      <div class="weather-grid">
        <div class="weather-box">
          <span>Temperature</span>
          <strong>${current.temperature_2m}°C</strong>
        </div>
        <div class="weather-box">
          <span>Humidity</span>
          <strong>${current.relative_humidity_2m}%</strong>
        </div>
        <div class="weather-box">
          <span>Wind</span>
          <strong>${current.wind_speed_10m} km/h</strong>
        </div>
      </div>
    `;
  } catch (error) {
    weatherContent.innerHTML = `<div class="error-state">Unable to load weather data.</div>`;
  }
}

async function loadQuote() {
  quoteContent.innerHTML = `<div class="loading-state">Fetching daily quote...</div>`;

  try {
    const response = await fetch("https://api.quotable.io/random");
    if (!response.ok) throw new Error("Quote API unavailable.");
    const data = await response.json();

    quoteContent.innerHTML = `
      <p class="quote-text">“${data.content}”</p>
      <p class="quote-author">— ${data.author}</p>
    `;
  } catch (error) {
    const fallbackQuotes = [
      { content: "First, solve the problem. Then, write the code.", author: "John Johnson" },
      { content: "Code is like humor. When you have to explain it, it’s bad.", author: "Cory House" },
      { content: "Programs must be written for people to read.", author: "Harold Abelson" }
    ];

    const randomQuote = fallbackQuotes[Math.floor(Math.random() * fallbackQuotes.length)];

    quoteContent.innerHTML = `
      <p class="quote-text">“${randomQuote.content}”</p>
      <p class="quote-author">— ${randomQuote.author}</p>
    `;
  }
}

function initializeTimer() {
  const savedTimer = JSON.parse(localStorage.getItem(STORAGE_KEYS.timerState));

  if (savedTimer) {
    timer.duration = savedTimer.duration;
    timer.remaining = savedTimer.remaining;
    timer.isRunning = false;
    timer.endTime = savedTimer.endTime || null;

    if (savedTimer.isRunning && savedTimer.endTime) {
      const secondsLeft = Math.max(0, Math.floor((savedTimer.endTime - Date.now()) / 1000));
      timer.remaining = secondsLeft;
      timer.isRunning = secondsLeft > 0;
      if (timer.isRunning) {
        startTimerInterval();
      }
    }
  }

  updateTimerDisplay();
}

function setTimerDuration(minutes) {
  pauseTimer();
  timer.duration = minutes * 60;
  timer.remaining = minutes * 60;
  updateTimerDisplay();
  persistTimerState();
}

function updateTimerDisplay() {
  const minutes = Math.floor(timer.remaining / 60);
  const seconds = timer.remaining % 60;
  timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function startTimer() {
  if (timer.isRunning) return;
  timer.isRunning = true;
  timer.endTime = Date.now() + timer.remaining * 1000;
  persistTimerState();
  startTimerInterval();
}

function startTimerInterval() {
  clearInterval(timer.intervalId);

  timer.intervalId = setInterval(() => {
    const secondsLeft = Math.max(0, Math.floor((timer.endTime - Date.now()) / 1000));
    timer.remaining = secondsLeft;
    updateTimerDisplay();
    persistTimerState();

    if (secondsLeft <= 0) {
      clearInterval(timer.intervalId);
      timer.isRunning = false;
      timer.endTime = null;
      persistTimerState();
      alert("Time's up!");
    }
  }, 1000);
}

function pauseTimer() {
  clearInterval(timer.intervalId);
  timer.isRunning = false;
  timer.endTime = null;
  persistTimerState();
}

function resetTimer() {
  pauseTimer();
  timer.remaining = timer.duration;
  updateTimerDisplay();
  persistTimerState();
}

function persistTimerState() {
  localStorage.setItem(
    STORAGE_KEYS.timerState,
    JSON.stringify({
      duration: timer.duration,
      remaining: timer.remaining,
      isRunning: timer.isRunning,
      endTime: timer.endTime
    })
  );
}

function initializeBookmarks() {
  renderBookmarks();
}

function handleAddBookmark(event) {
  event.preventDefault();

  const name = bookmarkNameInput.value.trim();
  const url = bookmarkURLInput.value.trim();

  if (!name || !url) return;

  bookmarks.push({ name, url });
  saveBookmarks();
  renderBookmarks();
  bookmarkForm.reset();
}

function renderBookmarks() {
  if (!bookmarks.length) {
    bookmarkList.innerHTML = `<li class="empty-state">No bookmarks yet.</li>`;
    return;
  }

  bookmarkList.innerHTML = bookmarks
    .map(
      (bookmark, index) => `
        <li class="bookmark-item">
          <a href="${bookmark.url}" target="_blank" rel="noopener noreferrer">
            ${bookmark.name}
            <span>${bookmark.url}</span>
          </a>
          <button class="delete-btn" data-bookmark-delete="${index}">Remove</button>
        </li>
      `
    )
    .join("");

  document.querySelectorAll("[data-bookmark-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      const index = Number(button.dataset.bookmarkDelete);
      bookmarks.splice(index, 1);
      saveBookmarks();
      renderBookmarks();
    });
  });
}

function saveBookmarks() {
  localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
}

function initializeTasks() {
  renderTasks();
}

function handleAddTask(event) {
  event.preventDefault();
  const value = taskInput.value.trim();
  if (!value) return;

  tasks.unshift({
    id: Date.now(),
    text: value,
    done: false
  });

  persistTasks();
  renderTasks();
  taskForm.reset();
}

function renderTasks() {
  if (!tasks.length) {
    taskList.innerHTML = `<li class="empty-state">No tasks yet.</li>`;
    return;
  }

  taskList.innerHTML = tasks
    .map(
      (task) => `
        <li class="task-item ${task.done ? "done" : ""}">
          <div class="task-main">
            <input type="checkbox" data-task-toggle="${task.id}" ${task.done ? "checked" : ""} />
            <span>${task.text}</span>
          </div>
          <button class="delete-btn" data-task-delete="${task.id}">Delete</button>
        </li>
      `
    )
    .join("");

  document.querySelectorAll("[data-task-toggle]").forEach((input) => {
    input.addEventListener("change", () => {
      const id = Number(input.dataset.taskToggle);
      tasks = tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
      persistTasks();
      renderTasks();
    });
  });

  document.querySelectorAll("[data-task-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      const id = Number(button.dataset.taskDelete);
      tasks = tasks.filter((task) => task.id !== id);
      persistTasks();
      renderTasks();
    });
  });
}

function persistTasks() {
  localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
}

function initializeNotes() {
  notesArea.value = localStorage.getItem(STORAGE_KEYS.notes) || "";
}

function persistNotes() {
  localStorage.setItem(STORAGE_KEYS.notes, notesArea.value);
}

function initializeDragAndDrop() {
  const widgets = document.querySelectorAll(".widget-card");
  let draggedItem = null;

  widgets.forEach((widget) => {
    widget.addEventListener("dragstart", () => {
      draggedItem = widget;
      widget.classList.add("dragging");
    });

    widget.addEventListener("dragend", () => {
      widget.classList.remove("dragging");
      draggedItem = null;
      saveWidgetOrder();
    });

    widget.addEventListener("dragover", (event) => {
      event.preventDefault();
      const currentItem = widget;

      if (draggedItem && draggedItem !== currentItem) {
        const allWidgets = [...dashboardGrid.querySelectorAll(".widget-card")];
        const draggedIndex = allWidgets.indexOf(draggedItem);
        const currentIndex = allWidgets.indexOf(currentItem);

        if (draggedIndex < currentIndex) {
          dashboardGrid.insertBefore(draggedItem, currentItem.nextSibling);
        } else {
          dashboardGrid.insertBefore(draggedItem, currentItem);
        }
      }
    });
  });
}

function saveWidgetOrder() {
  const order = [...dashboardGrid.querySelectorAll(".widget-card")].map((widget) => widget.dataset.widget);
  localStorage.setItem(STORAGE_KEYS.widgetOrder, JSON.stringify(order));
}

function applySavedWidgetOrder() {
  const savedOrder = JSON.parse(localStorage.getItem(STORAGE_KEYS.widgetOrder));
  if (!savedOrder || !savedOrder.length) return;

  const widgetsMap = {};
  document.querySelectorAll(".widget-card").forEach((widget) => {
    widgetsMap[widget.dataset.widget] = widget;
  });

  savedOrder.forEach((widgetKey) => {
    if (widgetsMap[widgetKey]) {
      dashboardGrid.appendChild(widgetsMap[widgetKey]);
    }
  });
}

function saveWidgetSizes() {
  const sizes = {};
  document.querySelectorAll(".widget-card").forEach((widget) => {
    sizes[widget.dataset.widget] = widget.dataset.size;
  });
  localStorage.setItem(STORAGE_KEYS.widgetSizes, JSON.stringify(sizes));
}

function applySavedWidgetSizes() {
  const savedSizes = JSON.parse(localStorage.getItem(STORAGE_KEYS.widgetSizes));
  if (!savedSizes) return;

  document.querySelectorAll(".widget-card").forEach((widget) => {
    const key = widget.dataset.widget;
    if (savedSizes[key]) {
      widget.dataset.size = savedSizes[key];
    }

    const control = document.querySelector(`[data-size-control="${key}"]`);
    if (control && savedSizes[key]) {
      control.value = savedSizes[key];
    }
  });
}

function handleSearchInput() {
  const query = commandSearch.value.trim().toLowerCase();

  if (!query) {
    searchResults.innerHTML = "";
    searchResults.classList.remove("show");
    selectedSearchIndex = -1;
    return;
  }

  const results = SEARCH_INDEX.filter((item) =>
    `${item.title} ${item.subtitle}`.toLowerCase().includes(query)
  ).slice(0, 6);

  if (!results.length) {
    searchResults.innerHTML = `<div class="search-item">No results found</div>`;
    searchResults.classList.add("show");
    selectedSearchIndex = -1;
    return;
  }

  searchResults.innerHTML = results
    .map(
      (item, index) => `
        <a class="search-item ${index === 0 ? "active" : ""}" href="${item.url}" target="_blank" rel="noopener noreferrer" data-search-item="${index}">
          ${item.title}
          <small>${item.subtitle}</small>
        </a>
      `
    )
    .join("");

  selectedSearchIndex = 0;
  searchResults.classList.add("show");
}

function handleSearchNavigation(event) {
  const items = [...searchResults.querySelectorAll(".search-item[href]")];
  if (!items.length) return;

  if (event.key === "ArrowDown") {
    event.preventDefault();
    selectedSearchIndex = (selectedSearchIndex + 1) % items.length;
    updateActiveSearchItem(items);
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    selectedSearchIndex = (selectedSearchIndex - 1 + items.length) % items.length;
    updateActiveSearchItem(items);
  }

  if (event.key === "Enter") {
    event.preventDefault();
    if (items[selectedSearchIndex]) {
      window.open(items[selectedSearchIndex].href, "_blank", "noopener,noreferrer");
    }
  }

  if (event.key === "Escape") {
    searchResults.classList.remove("show");
    commandSearch.blur();
  }
}

function updateActiveSearchItem(items) {
  items.forEach((item, index) => {
    item.classList.toggle("active", index === selectedSearchIndex);
  });
}

function exportConfig() {
  const data = {
    theme: localStorage.getItem(STORAGE_KEYS.theme) || "dark",
    githubUsername: localStorage.getItem(STORAGE_KEYS.githubUsername) || DEFAULTS.githubUsername,
    city: localStorage.getItem(STORAGE_KEYS.city) || DEFAULTS.city,
    bookmarks: JSON.parse(localStorage.getItem(STORAGE_KEYS.bookmarks)) || DEFAULTS.bookmarks,
    widgetOrder: JSON.parse(localStorage.getItem(STORAGE_KEYS.widgetOrder)) || [],
    widgetSizes: JSON.parse(localStorage.getItem(STORAGE_KEYS.widgetSizes)) || {},
    timerState: JSON.parse(localStorage.getItem(STORAGE_KEYS.timerState)) || null,
    tasks: JSON.parse(localStorage.getItem(STORAGE_KEYS.tasks)) || [],
    notes: localStorage.getItem(STORAGE_KEYS.notes) || ""
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "devdashboard-config.json";
  link.click();
  URL.revokeObjectURL(url);
}

function importConfig(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      if (data.theme) localStorage.setItem(STORAGE_KEYS.theme, data.theme);
      if (data.githubUsername) localStorage.setItem(STORAGE_KEYS.githubUsername, data.githubUsername);
      if (data.city) localStorage.setItem(STORAGE_KEYS.city, data.city);
      if (data.bookmarks) localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(data.bookmarks));
      if (data.widgetOrder) localStorage.setItem(STORAGE_KEYS.widgetOrder, JSON.stringify(data.widgetOrder));
      if (data.widgetSizes) localStorage.setItem(STORAGE_KEYS.widgetSizes, JSON.stringify(data.widgetSizes));
      if (data.timerState) localStorage.setItem(STORAGE_KEYS.timerState, JSON.stringify(data.timerState));
      if (data.tasks) localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(data.tasks));
      if (typeof data.notes === "string") localStorage.setItem(STORAGE_KEYS.notes, data.notes);

      location.reload();
    } catch {
      alert("Invalid config file.");
    }
  };
  reader.readAsText(file);
}

function registerKeyboardShortcuts() {
  document.addEventListener("keydown", (event) => {
    const tag = document.activeElement.tagName;
    const typing = tag === "INPUT" || tag === "TEXTAREA";

    if (event.key === "/" && !typing) {
      event.preventDefault();
      commandSearch.focus();
    }

    if (event.key.toLowerCase() === "t" && !typing) {
      toggleTheme();
    }

    if (event.key.toLowerCase() === "g" && !typing) {
      loadGitHubStats();
      loadContributionGraph();
    }

    if (event.key.toLowerCase() === "w" && !typing) {
      loadWeather();
    }

    if (event.key.toLowerCase() === "q" && !typing) {
      loadQuote();
    }

    if (event.key.toLowerCase() === "p" && !typing) {
      if (timer.isRunning) {
        pauseTimer();
      } else {
        startTimer();
      }
    }

    if (event.key.toLowerCase() === "n" && !typing) {
      taskInput.focus();
    }

    if (event.key.toLowerCase() === "e" && !typing) {
      exportConfig();
    }
  });
}

function registerPWA() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js");
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    installBtn.classList.remove("hidden");
  });
}