const state = {
  scores: [],
  query: "",
};

const grid = document.querySelector("[data-score-grid]");
const template = document.querySelector("#score-card-template");
const noResults = document.querySelector("[data-no-results]");
const searchInput = document.querySelector("[data-search]");
const licenseDialog = document.querySelector("[data-license-dialog]");
const licenseConsent = document.querySelector("[data-license-consent]");
const licenseAccept = document.querySelector("[data-license-accept]");
const licensePiece = document.querySelector("[data-license-piece]");
const licenseStatus = document.querySelector("[data-license-status]");
const licenseVersion = "1.0-2026-12-06";
let pendingDownload = null;

function normalize(value = "") {
  return value.toLowerCase().normalize("NFKD");
}

function formatViews(value) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function getSessionId() {
  const key = "ami-download-session";
  let value = sessionStorage.getItem(key);
  if (!value) {
    value = crypto.randomUUID();
    sessionStorage.setItem(key, value);
  }
  return value;
}

async function recordDownloadEvent(eventType, receiptId = "") {
  const endpoint = window.AMI_CONFIG?.downloadLogEndpoint?.trim();
  if (!endpoint) return { logged: false };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      eventType,
      receiptId,
      piece: pendingDownload.title,
      fileName: pendingDownload.fileName,
      licenseVersion,
      clientTime: new Date().toISOString(),
      sessionId: getSessionId(),
    }),
  });

  if (!response.ok) throw new Error(`Download log failed (${response.status})`);
  return response.json();
}

function startDownload() {
  const link = document.createElement("a");
  link.href = pendingDownload.href;
  link.download = pendingDownload.fileName;
  document.body.append(link);
  link.click();
  link.remove();
}

function openLicenseDialog(link) {
  pendingDownload = {
    href: link.href,
    title: link.dataset.pieceTitle,
    fileName: decodeURIComponent(new URL(link.href).pathname.split("/").pop()),
  };
  licensePiece.textContent = pendingDownload.title;
  licenseConsent.checked = false;
  licenseAccept.disabled = true;
  licenseStatus.hidden = true;
  licenseStatus.textContent = "";
  licenseDialog.showModal();
}

function renderScores() {
  const visible = state.scores.filter((score) => {
    const haystack = normalize([score.title, score.artist, score.note, score.year].join(" "));
    return haystack.includes(normalize(state.query));
  });

  grid.replaceChildren();
  noResults.hidden = visible.length !== 0;

  visible.forEach((score) => {
    const card = template.content.cloneNode(true);
    const image = card.querySelector("[data-card-image]");
    const videoLink = card.querySelector("[data-card-video]");
    const downloadLink = card.querySelector("[data-card-download]");
    const watchLink = card.querySelector("[data-card-watch]");

    image.src = score.image;
    image.alt = `${score.title} piano cover thumbnail`;
    videoLink.href = score.youtube;
    downloadLink.href = score.pdf;
    downloadLink.dataset.pieceTitle = score.title;
    downloadLink.setAttribute("aria-label", `Download sheet music for ${score.title} as a PDF`);
    watchLink.href = score.youtube;
    card.querySelector("[data-card-artist]").textContent = score.artist;
    card.querySelector("[data-card-year]").textContent = score.year;
    const views = card.querySelector("[data-card-views]");
    views.textContent = `${formatViews(score.views)} views`;
    views.title = `${new Intl.NumberFormat("en").format(score.views)} YouTube views`;
    card.querySelector("[data-card-title]").textContent = score.title;
    card.querySelector("[data-card-note]").textContent = score.note || "Piano arrangement by Ami";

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
    grid.innerHTML = '<p class="loading-card">The sheet music list could not be loaded. Please refresh the page.</p>';
  }
}

searchInput.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderScores();
});

grid.addEventListener("click", (event) => {
  const link = event.target.closest("[data-card-download]");
  if (!link) return;
  event.preventDefault();
  openLicenseDialog(link);
});

licenseConsent.addEventListener("change", () => {
  licenseAccept.disabled = !licenseConsent.checked;
});

licenseAccept.addEventListener("click", async () => {
  if (!pendingDownload || !licenseConsent.checked) return;

  licenseAccept.disabled = true;
  licenseStatus.hidden = false;
  licenseStatus.textContent = "Preparing your download…";

  try {
    const acceptance = await recordDownloadEvent("license_accepted");
    startDownload();
    recordDownloadEvent("download_started", acceptance.receiptId || "").catch(console.error);
    licenseDialog.close("accepted");
  } catch (error) {
    console.error(error);
    if (window.AMI_CONFIG?.requireDownloadLog) {
      licenseStatus.textContent = "The download record could not be saved. Please try again.";
      licenseAccept.disabled = false;
      return;
    }
    startDownload();
    licenseDialog.close("accepted");
  }
});

licenseDialog.addEventListener("close", () => {
  pendingDownload = null;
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
