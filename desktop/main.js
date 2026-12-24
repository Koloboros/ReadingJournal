/* Bizim Ev masaüstü kabuğu: yayındaki siteyi kendi penceresinde açar.
   Uygulama kodu ve kitaplıklar hep siteden gelir, bu yüzden site güncellenince uygulama da güncellenir;
   GitHub anahtarı ve arama anahtarları bu pencerenin kendi deposunda kalır. */
const {app, BrowserWindow, Menu, shell, clipboard, dialog, session} = require('electron');
const path = require('path');
const fs = require('fs');

const START = process.env.BIZIMEV_URL || 'https://koloboros.github.io/ReadingJournal/';
const HOME = new URL(START);
const isApp = u => { try { const x = new URL(u); return x.origin === HOME.origin && x.pathname.startsWith(HOME.pathname) } catch { return false } };
const isWeb = u => /^https?:\/\//i.test(u);

let win = null;

/* pencere boyutu ve yeri bir sonraki açılışta hatırlanır */
const stateFile = () => path.join(app.getPath('userData'), 'pencere.json');
const readState = () => { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')) } catch { return {} } };
const saveState = () => {
  if (!win || win.isDestroyed()) return;
  const s = {...win.getNormalBounds(), max: win.isMaximized()};
  try { fs.writeFileSync(stateFile(), JSON.stringify(s)) } catch {}
};

function showOffline() {
  win.loadFile(path.join(__dirname, 'offline.html'), {query: {u: START}});
}

/* arkadaştan gelen kurulum bağlantısı panodan alınır */
async function pasteSetupLink() {
  const t = String(await clipboard.readText() || '').trim();
  if (!isApp(t) || !/[#&]kurulum=/.test(t)) {
    dialog.showMessageBox(win, {type: 'info', title: 'Bizim Ev', message: 'Panoda kurulum bağlantısı yok.', detail: 'Önce sana gönderilen kurulum bağlantısını kopyala, sonra bu seçeneğe yeniden tıkla.'});
    return;
  }
  await win.loadURL(t).catch(() => {});
  win.webContents.reload();
}

function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label: 'Bizim Ev', submenu: [
      {label: 'Ana sayfa', accelerator: 'Alt+Home', click: () => win.loadURL(START)},
      {label: 'Yenile', accelerator: 'F5', click: () => win.webContents.reloadIgnoringCache()},
      {label: 'Kurulum bağlantısını yapıştır', click: pasteSetupLink},
      {type: 'separator'},
      {label: 'Çıkış', role: 'quit'}
    ]},
    {label: 'Düzen', submenu: [
      {label: 'Geri al', role: 'undo'}, {label: 'Yinele', role: 'redo'}, {type: 'separator'},
      {label: 'Kes', role: 'cut'}, {label: 'Kopyala', role: 'copy'}, {label: 'Yapıştır', role: 'paste'}, {label: 'Tümünü seç', role: 'selectAll'}
    ]},
    {label: 'Görünüm', submenu: [
      {label: 'Yakınlaştır', role: 'zoomIn', accelerator: 'CmdOrCtrl+='},
      {label: 'Uzaklaştır', role: 'zoomOut'},
      {label: 'Gerçek boyut', role: 'resetZoom'},
      {type: 'separator'},
      {label: 'Tam ekran', role: 'togglefullscreen'}
    ]}
  ]));
}

function createWindow() {
  const s = readState();
  win = new BrowserWindow({
    width: s.width || 1280, height: s.height || 860, x: s.x, y: s.y,
    minWidth: 380, minHeight: 520,
    title: 'Bizim Ev', backgroundColor: '#FCEBD9', autoHideMenuBar: true, show: false,
    webPreferences: {contextIsolation: true, sandbox: true, nodeIntegration: false}
  });
  if (s.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', saveState);
  win.on('closed', () => { win = null });

  const wc = win.webContents;
  /* uygulamanın dışına çıkan her bağlantı varsayılan tarayıcıda açılır */
  wc.setWindowOpenHandler(({url}) => { if (isWeb(url)) shell.openExternal(url); return {action: 'deny'} });
  wc.on('will-navigate', (e, url) => {
    if (isApp(url)) return;
    e.preventDefault();
    if (isWeb(url)) shell.openExternal(url);
  });
  wc.on('did-fail-load', (e, code, desc, url, isMainFrame) => { if (isMainFrame && code !== -3) showOffline() });
  wc.on('context-menu', (e, p) => {
    const items = [];
    if (p.isEditable) items.push({label: 'Kes', role: 'cut'}, {label: 'Kopyala', role: 'copy'}, {label: 'Yapıştır', role: 'paste'}, {label: 'Tümünü seç', role: 'selectAll'});
    else if (p.selectionText) items.push({label: 'Kopyala', role: 'copy'});
    if (p.linkURL && isWeb(p.linkURL)) items.push({label: 'Bağlantıyı kopyala', click: () => clipboard.writeText(p.linkURL)});
    if (items.length) Menu.buildFromTemplate(items).popup({window: win});
  });

  win.loadURL(START);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } });
  app.whenReady().then(() => {
    /* site yalnızca panoya yazmak ister; başka hiçbir izin verilmez */
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'clipboard-sanitized-write'));
    buildMenu();
    createWindow();
    app.on('activate', () => { if (!win) createWindow() });
  });
  app.on('window-all-closed', () => app.quit());
}
