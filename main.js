const { app, BrowserWindow, WebContentsView, ipcMain, session, shell } = require("electron");
const path = require("node:path");
const { normalizeAddress } = require("./browser-utils");

let window;
let tabs = [];
let activeTabId = null;
let nextTabId = 1;
let bounds = { x: 224, y: 112, width: 900, height: 600 };

const getTab = id => tabs.find(tab => tab.id === id);

function sendState() {
  if (!window || window.isDestroyed()) return;
  window.webContents.send("browser:state", {
    tabs: tabs.map(tab => ({
      id: tab.id,
      title: tab.title,
      url: tab.url,
      loading: tab.loading,
      canGoBack: tab.view.webContents.canGoBack(),
      canGoForward: tab.view.webContents.canGoForward(),
      isHome: tab.isHome
    })),
    activeTabId
  });
}

function updateBounds() {
  if (!window || window.isDestroyed()) return;
  const [width, height] = window.getContentSize();
  bounds = {
    x: 224,
    y: 112,
    width: Math.max(0, width - 224),
    height: Math.max(0, height - 112)
  };
  const tab = getTab(activeTabId);
  if (tab && !tab.isHome) tab.view.setBounds(bounds);
}

function activateTab(id) {
  const tab = getTab(id);
  if (!tab) return;
  for (const item of tabs) {
    if (item.view.webContents.isDestroyed()) continue;
    if (item.id === id && !item.isHome) {
      if (!window.contentView.children.includes(item.view)) window.contentView.addChildView(item.view);
      item.view.setBounds(bounds);
    } else if (window.contentView.children.includes(item.view)) {
      window.contentView.removeChildView(item.view);
    }
  }
  activeTabId = id;
  sendState();
}

function normalizeAddress(input) {
  const value = input.trim();
  if (!value) return "https://duckduckgo.com";
  if (/^(https?|file):\/\//i.test(value)) return value;
  if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(value)) return "http://" + value;
  if (/^[^\s]+\.[^\s]+$/.test(value) && !value.includes(" ")) return "https://" + value;
  return "https://duckduckgo.com/?q=" + encodeURIComponent(value);
}

function createTab(address = "", activate = true) {
  const id = nextTabId++;
  const view = new WebContentsView({
    webPreferences: {
      partition: "persist:zero-browser",
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  const tab = {
    id,
    view,
    title: "New Tab",
    url: "",
    loading: false,
    isHome: !address
  };
  tabs.push(tab);
  view.webContents.setWindowOpenHandler(({ url }) => {
    createTab(url, true);
    return { action: "deny" };
  });
  view.webContents.on("page-title-updated", (_, title) => {
    tab.title = title || "New Tab";
    sendState();
  });
  view.webContents.on("did-navigate", (_, url) => {
    tab.url = url;
    tab.isHome = false;
    sendState();
  });
  view.webContents.on("did-navigate-in-page", (_, url) => {
    tab.url = url;
    sendState();
  });
  view.webContents.on("did-start-loading", () => {
    tab.loading = true;
    sendState();
  });
  view.webContents.on("did-stop-loading", () => {
    tab.loading = false;
    sendState();
  });
  view.webContents.on("render-process-gone", () => {
    tab.title = "Page crashed";
    sendState();
  });
  view.webContents.on("will-navigate", (event, url) => {
    if (!/^https?:|^file:/i.test(url)) event.preventDefault();
  });
  if (address) view.webContents.loadURL(normalizeAddress(address));
  if (activate) activateTab(id);
  return id;
}

function closeTab(id) {
  const index = tabs.findIndex(tab => tab.id === id);
  if (index < 0) return;
  const [tab] = tabs.splice(index, 1);
  if (window.contentView.children.includes(tab.view)) window.contentView.removeChildView(tab.view);
  if (!tab.view.webContents.isDestroyed()) tab.view.webContents.close();
  if (activeTabId === id) {
    if (tabs.length) activateTab(tabs[Math.max(0, index - 1)].id);
    else createTab("", true);
  }
  sendState();
}

function createWindow() {
  window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 850,
    minHeight: 600,
    backgroundColor: "#101014",
    title: "Zero Browser",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  window.loadFile("index.html");
  window.on("resize", updateBounds);
  window.on("closed", () => {
    window = null;
    tabs = [];
    activeTabId = null;
  });
  window.webContents.on("did-finish-load", () => {
    updateBounds();
    createTab("", true);
  });
}

ipcMain.handle("browser:new-tab", () => createTab("", true));
ipcMain.handle("browser:activate-tab", (_, id) => activateTab(id));
ipcMain.handle("browser:close-tab", (_, id) => closeTab(id));
ipcMain.handle("browser:navigate", (_, input) => {
  const tab = getTab(activeTabId);
  if (!tab) return;
  tab.isHome = false;
  if (window.contentView.children.includes(tab.view) === false) window.contentView.addChildView(tab.view);
  updateBounds();
  tab.view.webContents.loadURL(normalizeAddress(input));
});
ipcMain.handle("browser:back", () => {
  const tab = getTab(activeTabId);
  if (tab?.view.webContents.canGoBack()) tab.view.webContents.goBack();
});
ipcMain.handle("browser:forward", () => {
  const tab = getTab(activeTabId);
  if (tab?.view.webContents.canGoForward()) tab.view.webContents.goForward();
});
ipcMain.handle("browser:reload", () => {
  const tab = getTab(activeTabId);
  if (tab) tab.view.webContents.reload();
});
ipcMain.handle("browser:stop", () => {
  const tab = getTab(activeTabId);
  if (tab) tab.view.webContents.stop();
});
ipcMain.handle("browser:home", () => {
  const tab = getTab(activeTabId);
  if (!tab) return;
  tab.isHome = true;
  if (window.contentView.children.includes(tab.view)) window.contentView.removeChildView(tab.view);
  tab.url = "";
  tab.title = "New Tab";
  sendState();
});
ipcMain.handle("browser:external", (_, url) => shell.openExternal(url));
ipcMain.handle("browser:state", () => ({
  tabs: tabs.map(tab => ({ id: tab.id, title: tab.title, url: tab.url, loading: tab.loading, canGoBack: tab.view.webContents.canGoBack(), canGoForward: tab.view.webContents.canGoForward(), isHome: tab.isHome })),
  activeTabId
}));

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(["fullscreen", "pointerLock"].includes(permission));
  });
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
