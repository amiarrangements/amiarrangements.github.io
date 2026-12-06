const state = {
  scores: [],
  query: "",
  filter: "all",
};

const grid = document.querySelector("[data-score-grid]");
const template = document.querySelector("#score-card-template");
const noResults = document.querySelector("[data-no-results]");
const searchInput = document.querySelector("[data-search]");
const filterButtons = [...document.querySelectorAll("[data-filter]")];

function normalize(value = "") {
  return value.toLowerCase().normalize("NFKD");
}

function formatViews(value) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function renderScores() {
  const visible = state.scores.filter((score) => {
    const matchesFilter = state.filter === "all" || score.status === state.filter;
    const haystack = normalize([score.title, score.artist, score.note, score.year].join(" "));
    return matchesFilter && haystack.includes(normalize(state.query));
  });

  grid.replaceChildren();
  noResults.hidden = visible.length !== 0;

  visible.forEach((score) => {
    const card = template.content.cloneNode(true);
    const isAvailable = score.status === "available" && Boolean(score.pdf);
    const image = card.querySelector("[data-card-image]");
    const videoLink = card.querySelector("[data-card-video]");
    const watchLink = card.querySelector("[data-card-watch]");
    const downloadLink = card.querySelector("[data-card-download]");
    const badge = card.querySelector("[data-card-badge]");

    image.src = score.image;
    image.alt = `${score.title} piano cover thumbnail`;
    videoLink.href = score.youtube;
    watchLink.href = score.youtube;
    card.querySelector("[data-card-artist]").textContent = score.artist;
    card.querySelector("[data-card-year]").textContent = score.year;
    const views = card.querySelector("[data-card-views]");
    views.textContent = `${formatViews(score.views)} views`;
    views.title = `${new Intl.NumberFormat("en").format(score.views)} YouTube views`;
    card.querySelector("[data-card-title]").textContent = score.title;
    card.querySelector("[data-card-note]").textContent = score.note || "Piano arrangement by Ami";

    if (isAvailable) {
      badge.textContent = `PDF · v${score.version || "1.0"}`;
      badge.classList.add("available");
      downloadLink.href = score.pdf;
      downloadLink.setAttribute("download", "");
    } else {
      badge.textContent = "Score coming soon";
      downloadLink.setAttribute("aria-disabled", "true");
      downloadLink.setAttribute("tabindex", "-1");
      card.querySelector("[data-download-label]").textContent = "Score coming soon";
    }

    grid.append(card);
  });
}

async function loadScores() {
  try {
    const response = await fetch("data/scores.json");
    if (!response.ok) throw new Error(`Could not load scores (${response.status})`);
    state.scores = await response.json();
    renderScores();
  } catch (error) {
    console.error(error);
    grid.innerHTML = '<p class="loading-card">The score list could not be loaded. Please refresh the page.</p>';
  }
}

searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderScores();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    renderScores();
  });
});

const header = document.querySelector("[data-header]");
const menuButton = document.querySelector("[data-menu-button]");
const nav = document.querySelector("[data-nav]");

function setMenu(open) {
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  nav.classList.toggle("is-open", open);
  document.body.classList.toggle("menu-open", open);
}

menuButton.addEventListener("click", () => setMenu(menuButton.getAttribute("aria-expanded") !== "true"));
nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
window.addEventListener("scroll", () => header.classList.toggle("is-scrolled", window.scrollY > 16), { passive: true });
window.addEventListener("keydown", (event) => { if (event.key === "Escape") setMenu(false); });

document.querySelector("[data-year]").textContent = new Date().getFullYear();
loadScores();
