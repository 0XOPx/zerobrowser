const $ = selector => document.querySelector(selector);
const horizontalTabs = $("#horizontalTabs");
const verticalTabs = $("#verticalTabs");
const address = $("#address");
const homePage = $("#homePage");
const panel = $("#panel");
let state = { tabs: [], activeTabId: null };
let bookmarks = JSON.parse(localStorage.getItem("zero-bookmarks") || "[]");
let historyItems = JSON.parse(localStorage.getItem("zero-history") || "[]");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function activeTab() {
  return state.tabs.find(tab => tab.id === state.activeTabId);
}

function renderTabs() {
  horizontalTabs.innerHTML = "";
  verticalTabs.innerHTML = "";
  for (const tab of state.tabs) {
    const active = tab.id === state.activeTabId;
    const title = tab.title || "New Tab";
    const top = document.createElement("div");
    top.className = "horizontal-tab" + (active ? " active" : "");
    top.innerHTML = '<span class="tab-label"></span><button class="tab-close" title="Close tab">×</button>';
    top.querySelector(".tab-label").textContent = title;
    top.addEventListener("click", event => {
      if (event.target.closest(".tab-close")) return;
      window.zero.activateTab(tab.id);
    });
    top.querySelector(".tab-close").addEventListener("click", event => {
      event.stopPropagation();
      window.zero.closeTab(tab.id);
    });
    horizontalTabs.append(top);

    const side = document.createElement("div");
    side.className = "vertical-tab" + (active ? " active" : "");
    side.innerHTML = '<span class="tab-symbol">◈</span><span class="tab-label"></span><button class="tab-close" title="Close tab">×</button>';
    side.querySelector(".tab-label").textContent = title;
    side.addEventListener("click", event => {
      if (event.target.closest(".tab-close")) return;
      window.zero.activateTab(tab.id);
    });
    side.querySelector(".tab-close").addEventListener("click", event => {
      event.stopPropagation();
      window.zero.closeTab(tab.id);
    });
    verticalTabs.append(side);
  }
  const tab = activeTab();
  if (tab) {
    address.value = tab.url || "";
    homePage.style.display = tab.isHome ? "grid" : "none";
    $("#back").disabled = !tab.canGoBack;
    $("#forward").disabled = !tab.canGoForward;
    $("#reload").textContent = tab.loading ? "×" : "↻";
  } else {
    homePage.style.display = "grid";
    address.value = "";
  }
}

function applyState(next) {
  state = next;
  renderTabs();
}

function navigate(value) {
  const input = value.trim();
  if (!input) return;
  window.zero.navigate(input);
  historyItems.unshift({ value: input, time: Date.now() });
  historyItems = historyItems.slice(0, 300);
  localStorage.setItem("zero-history", JSON.stringify(historyItems));
  panel.classList.add("hidden");
}

$("#addressForm").addEventListener("submit", event => {
  event.preventDefault();
  navigate(address.value);
});
$("#homeSearch").addEventListener("submit", event => {
  event.preventDefault();
  navigate($("#homeInput").value);
});
$("#newTab").addEventListener("click", () => window.zero.newTab());
$("#sidebarNew").addEventListener("click", () => window.zero.newTab());
$("#back").addEventListener("click", () => window.zero.back());
$("#forward").addEventListener("click", () => window.zero.forward());
$("#reload").addEventListener("click", () => {
  if ($("#reload").textContent === "×") window.zero.stop();
  else window.zero.reload();
});
$("#home").addEventListener("click", () => window.zero.home());
$("#bookmark").addEventListener("click", () => {
  const tab = activeTab();
  if (!tab || !tab.url) return;
  if (!bookmarks.some(item => item.url === tab.url)) bookmarks.unshift({ title: tab.title, url: tab.url });
  localStorage.setItem("zero-bookmarks", JSON.stringify(bookmarks));
  $("#bookmark").textContent = "★";
  setTimeout(() => $("#bookmark").textContent = "☆", 900);
});
$("#menu").addEventListener("click", () => {
  $("#panelTitle").textContent = "Zero Browser";
  $("#panelContent").innerHTML = '<button class="panel-entry" data-action="bookmarks">☆　Bookmarks</button><button class="panel-entry" data-action="history">◷　History</button><button class="panel-entry" data-action="new">＋　New tab</button><button class="panel-entry" data-action="home">⌂　Home</button>';
  panel.classList.remove("hidden");
});
$("#panelClose").addEventListener("click", () => panel.classList.add("hidden"));
$("#panelContent").addEventListener("click", event => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "bookmarks") showList("Bookmarks", bookmarks);
  if (action === "history") showList("History", historyItems.map(item => ({ title: item.value, url: item.value })));
  if (action === "new") window.zero.newTab();
  if (action === "home") window.zero.home();
  const entry = event.target.closest("[data-url]");
  if (entry) navigate(entry.dataset.url);
});
function showList(title, items) {
  $("#panelTitle").textContent = title;
  $("#panelContent").innerHTML = items.length ? items.map((item, index) => '<button class="panel-entry" data-index="' + index + '">' + escapeHtml(item.title || item.url) + '</button>').join("") : '<div class="panel-entry">Nothing here yet.</div>';
  $("#panelContent").onclick = event => {
    const index = event.target.closest("[data-index]")?.dataset.index;
    if (index !== undefined) navigate(items[Number(index)].url);
  };
  panel.classList.remove("hidden");
}
$("#bookmarksButton").addEventListener("click", () => showList("Bookmarks", bookmarks));
$("#historyButton").addEventListener("click", () => showList("History", historyItems.map(item => ({ title: item.value, url: item.value }))));
document.querySelectorAll(".quick-links button").forEach(button => button.addEventListener("click", () => navigate(button.dataset.url)));
window.zero.onState(applyState);
window.zero.getState().then(applyState);
document.addEventListener("keydown", event => {
  if (event.ctrlKey && event.key.toLowerCase() === "t") { event.preventDefault(); window.zero.newTab(); }
  if (event.ctrlKey && event.key.toLowerCase() === "w") { event.preventDefault(); window.zero.closeTab(state.activeTabId); }
  if (event.ctrlKey && event.key.toLowerCase() === "l") { event.preventDefault(); address.focus(); address.select(); }
  if (event.ctrlKey && event.key.toLowerCase() === "r") { event.preventDefault(); window.zero.reload(); }
  if (event.ctrlKey && event.key === "Tab") {
    event.preventDefault();
    const index = state.tabs.findIndex(tab => tab.id === state.activeTabId);
    const next = state.tabs[(index + 1) % state.tabs.length];
    if (next) window.zero.activateTab(next.id);
  }
  if (event.key === "Escape") panel.classList.add("hidden");
});
