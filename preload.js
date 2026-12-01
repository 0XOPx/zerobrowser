const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("zero", {
  newTab: () => ipcRenderer.invoke("browser:new-tab"),
  activateTab: id => ipcRenderer.invoke("browser:activate-tab", id),
  closeTab: id => ipcRenderer.invoke("browser:close-tab", id),
  navigate: value => ipcRenderer.invoke("browser:navigate", value),
  back: () => ipcRenderer.invoke("browser:back"),
  forward: () => ipcRenderer.invoke("browser:forward"),
  reload: () => ipcRenderer.invoke("browser:reload"),
  stop: () => ipcRenderer.invoke("browser:stop"),
  home: () => ipcRenderer.invoke("browser:home"),
  external: url => ipcRenderer.invoke("browser:external", url),
  getState: () => ipcRenderer.invoke("browser:state"),
  onState: callback => ipcRenderer.on("browser:state", (_, state) => callback(state))
});
