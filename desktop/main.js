/* KoloHub masaüstü kabuğu: ana ekran + içine gömülü araçlar.
   - app://hub/ ana ekrandır; her aracın kendi adresi vardır (app://bizim-ev/ gibi), dosyaları exe'nin içinden gelir.
   - app://<araç>/data/… adresleri veri klasöründeki <araç>/ alt klasörüne bağlanır: GET dosyayı okur, PUT yazar.
   - Yeni araç eklemek: dosyalarını pakete koy (package.json → extraResources) ve ARACLAR listesine bir satır ekle. */
const {app, BrowserWindow, Menu, shell, clipboard, dialog, session, protocol, net} = require('electron');
const path = require('path');
const fs = require('fs');

const HUB = 'app://hub/';
const HUBDIR = path.join(__dirname, 'hub');
const ARAC = 'bizim-ev';
const HOME = `app://${ARAC}/`;
/* dosyalar: aracın sunulmasına izin verilen dosya ve klasörleri */
const ARACLAR = [
  {id: ARAC, ad: 'Bizim Ev', aciklama: 'Kitap, film ve oyun günlüğü', dosyalar: /^(index\.html$|css\/|js\/)/,
    dir: app.isPackaged ? path.join(process.resourcesPath, ARAC) : path.join(__dirname, '..')}
];
/* eski yer: kitaplıklar buradan bir kez alınır */
const KAYNAK = {
  agac: process.env.BIZIMEV_AGAC || 'https://api.github.com/repos/Koloboros/ReadingJournal/git/trees/main?recursive=1',
  ham: process.env.BIZIMEV_HAM || 'https://raw.githubusercontent.com/Koloboros/ReadingJournal/main/'
};
const KISILER = ['duygu', 'can'];
const tasinacak = p => ['data/kisiler.json', 'data/kesfet.json', 'data/ortak/can-duygu.json', ...KISILER.map(k => `data/kitapliklar/${k}.json`)].includes(p) || p.startsWith('data/cocuk/');

const isApp = u => { try { const x = new URL(u); return x.protocol === 'app:' && (x.host === 'hub' || ARACLAR.some(a => a.id === x.host)) } catch { return false } };
const hubda = () => { try { return new URL(win.webContents.getURL()).host === 'hub' } catch { return true } };
const isWeb = u => /^https?:\/\//i.test(u);

let win = null, kapaniyor = false;

/* ---------- ayarlar: veri klasörünün yeri, pencere boyutu ---------- */
const ayarDosyasi = () => path.join(app.getPath('userData'), 'ayarlar.json');
let ayar = {};
const ayarOku = () => { try { ayar = JSON.parse(fs.readFileSync(ayarDosyasi(), 'utf8')) } catch { ayar = {} } };
const ayarYaz = () => { try { fs.writeFileSync(ayarDosyasi(), JSON.stringify(ayar, null, 1)) } catch {} };
/* kod KoloHub klasöründe, kayıtlar onun içindeki veri/ alt klasöründe durur (veri/ git'e girmez) */
const varsayilanVeri = () => path.join(app.getPath('videos'), 'Projeler', 'Apps', 'KoloHub', 'veri');
const veriKoku = () => process.env.KOLOHUB_VERI || ayar.veri || varsayilanVeri();
const veriDir = (arac = ARAC) => path.join(veriKoku(), arac);
const veriVar = kok => fs.existsSync(path.join(kok, ARAC, 'kisiler.json'));

/* ---------- app:// adresleri ---------- */
protocol.registerSchemesAsPrivileged([{scheme: 'app', privileges: {standard: true, secure: true, supportFetchAPI: true, stream: true}}]);
const MIME = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml'};
const yanit = (status, body = '', type = 'text/plain; charset=utf-8') => new Response(body, {status, headers: {'content-type': type, 'cache-control': 'no-store'}});
/* önce yanına yaz, sonra yerine koy: yazma yarıda kalırsa eski dosya bozulmaz */
function guvenliYaz(file, buf) {
  fs.mkdirSync(path.dirname(file), {recursive: true});
  const tmp = file + '.yaziliyor';
  fs.writeFileSync(tmp, buf);
  try { fs.renameSync(tmp, file) } catch { fs.writeFileSync(file, buf); try { fs.unlinkSync(tmp) } catch {} }
}
async function appIstegi(req) {
  const u = new URL(req.url);
  const arac = ARACLAR.find(a => a.id === u.host);
  if (!arac && u.host !== 'hub') return yanit(404);
  let p; try { p = decodeURIComponent(u.pathname) } catch { return yanit(400) }
  if (/[\\\0]/.test(p)) return yanit(400);
  if (p === '/' || p === '') p = '/index.html';
  if (!arac) {
    /* ana ekran: araç listesi ve klasör açma */
    if (p === '/hub.json') return yanit(200, JSON.stringify({surum: app.getVersion(), veri: veriKoku(), araclar: ARACLAR.map(a => ({id: a.id, ad: a.ad, aciklama: a.aciklama, adres: `app://${a.id}/`}))}), MIME['.json']);
    if (p === '/_/klasor-ac') {
      /* yalnızca ana ekran açıkken çalışır; araç sayfaları bu adresi kullanamaz */
      if (req.method !== 'POST' || !hubda()) return yanit(403);
      fs.mkdirSync(veriKoku(), {recursive: true}); shell.openPath(veriKoku());
      return yanit(200, '{}', MIME['.json']);
    }
  }
  const veri = !!arac && p.startsWith('/data/');
  const rel = veri ? p.slice(6) : p.slice(1);
  if (!veri && !(arac ? arac.dosyalar : /^(index\.html$|ikon\/)/).test(rel)) return yanit(404);
  const base = veri ? veriDir(arac.id) : arac ? arac.dir : HUBDIR;
  const file = path.resolve(base, rel);
  if (!file.startsWith(base + path.sep)) return yanit(403);
  const ext = path.extname(file).toLowerCase();
  if (req.method === 'GET') {
    try { return yanit(200, fs.readFileSync(file), MIME[ext] || 'application/octet-stream') }
    catch (e) { return yanit(e.code === 'ENOENT' || e.code === 'EISDIR' ? 404 : 500) }
  }
  if (req.method === 'PUT' && veri && (ext === '.json' || ext === '.jpg')) {
    try {
      const buf = Buffer.from(await req.arrayBuffer());
      if (ext === '.json') JSON.parse(buf.toString('utf8'));
      guvenliYaz(file, buf);
      return yanit(200, '{}', MIME['.json']);
    } catch { return yanit(500) }
  }
  return yanit(405);
}

/* ---------- ilk açılış: veri klasörü ve taşıma ---------- */
const durum = (b, m) => win.loadFile(path.join(__dirname, 'durum.html'), {query: {b, m}});
async function indir(url, json) {
  const r = await net.fetch(url, {cache: 'no-store'});
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return json ? r.json() : Buffer.from(await r.arrayBuffer());
}
/* kitaplıkları eski yerinden indirir; hepsi inmeden veri klasörüne hiçbir şey konmaz */
async function tasi() {
  const hedef = veriDir(), gecici = hedef + '.tasiniyor';
  fs.rmSync(gecici, {recursive: true, force: true});
  const agac = await indir(KAYNAK.agac, true);
  if (agac.truncated) throw new Error('dosya listesi eksik geldi');
  const dosyalar = (agac.tree || []).filter(x => x.type === 'blob' && tasinacak(x.path)).map(x => x.path);
  if (!dosyalar.includes('data/kisiler.json')) throw new Error('kişi listesi bulunamadı');
  let biten = 0, sira = 0;
  const isci = async () => {
    while (sira < dosyalar.length) {
      const p = dosyalar[sira++];
      let buf = await indir(KAYNAK.ham + p.split('/').map(encodeURIComponent).join('/'));
      if (p === 'data/kisiler.json') {
        const j = JSON.parse(buf.toString('utf8'));
        j.kisiler = (j.kisiler || []).filter(k => KISILER.includes(k.id));
        buf = Buffer.from(JSON.stringify(j, null, 1));
      }
      const f = path.join(gecici, p.slice(5));
      fs.mkdirSync(path.dirname(f), {recursive: true});
      fs.writeFileSync(f, buf);
      biten++;
      if (win && !win.isDestroyed()) win.webContents.executeJavaScript(`window.ilerle&&ilerle(${biten},${dosyalar.length})`).catch(() => {});
    }
  };
  await Promise.all(Array.from({length: 6}, isci));
  fs.mkdirSync(path.dirname(hedef), {recursive: true});
  fs.rmSync(hedef, {recursive: true, force: true});
  fs.renameSync(gecici, hedef);
  return dosyalar.length;
}
async function hazirla() {
  while (!veriVar(veriKoku())) {
    await durum('Kitaplıklar taşınıyor…', 'Kayıtların bu bilgisayara indiriliyor. Bu yalnızca bir kez yapılır.');
    try { await tasi(); break }
    catch (e) {
      const r = await dialog.showMessageBox(win, {
        type: 'warning', title: 'KoloHub', message: 'Kitaplıklar indirilemedi.',
        detail: `İnternet bağlantını kontrol edip yeniden dene.\n\n(${e.message})`,
        buttons: ['Yeniden dene', 'Boş başla', 'Çık'], defaultId: 0, cancelId: 2
      });
      if (r.response === 2) { app.exit(0); return false }
      if (r.response === 1) { guvenliYaz(path.join(veriDir(), 'kisiler.json'), Buffer.from(JSON.stringify({kisiler: []}, null, 1))); break }
    }
  }
  return true;
}

/* ---------- menü işleri ---------- */
/* bekleyen değişiklik varsa diske yazılmasını bekler */
const KAYDET = `(async()=>{if(typeof Store==='undefined')return;for(let i=0;i<40&&(Store.msgs.length||Store.flushing);i++){if(Store.flushing)await new Promise(r=>setTimeout(r,100));else await Store.flush()}})()`;
const kaydiBitir = () => Promise.race([
  win.webContents.executeJavaScript(KAYDET).catch(() => {}),
  new Promise(r => setTimeout(r, 5000))
]);
const anaEkran = async () => { await kaydiBitir(); win.loadURL(HUB) };
/* araç sayfalarının sol altına "KoloHub'a dön" düğmesi konur */
const DON_CSS = `#kolohub-don{position:fixed;left:14px;bottom:14px;z-index:30;display:flex;align-items:center;gap:6px;padding:8px 14px 8px 10px;border:1px solid rgba(90,60,80,.25);border-radius:999px;background:#FFFAF3;color:#3F3245;font:600 13px "Segoe UI",system-ui,sans-serif;box-shadow:0 4px 12px rgba(90,60,80,.18);cursor:pointer;opacity:.9}#kolohub-don:hover{opacity:1}#kolohub-don:focus-visible{outline:3px solid #B5546C;outline-offset:2px}#kolohub-don svg{width:16px;height:16px}html[data-view="mobile"] #kolohub-don{bottom:76px}@media print{#kolohub-don{display:none}}`;
const DON_JS = `(()=>{if(document.getElementById('kolohub-don'))return;const b=document.createElement('button');b.id='kolohub-don';b.type='button';b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg><span>KoloHub</span>';b.setAttribute('aria-label','KoloHub ana ekranına dön');b.addEventListener('click',async()=>{b.disabled=true;try{await ${KAYDET}}catch{}location.href='${HUB}'});document.body.append(b)})()`;
async function klasorDegistir() {
  const s = await dialog.showOpenDialog(win, {title: 'Yeni veri klasörü', properties: ['openDirectory', 'createDirectory']});
  if (s.canceled || !s.filePaths[0]) return;
  const yeni = s.filePaths[0], eski = veriKoku();
  if (path.resolve(yeni) === path.resolve(eski)) return;
  await kaydiBitir();
  const neredeydi = hubda() ? HUB : win.webContents.getURL();
  if (veriVar(yeni)) {
    const r = await dialog.showMessageBox(win, {type: 'question', title: 'KoloHub', message: 'Bu klasörde zaten kayıtlar var.', detail: 'Oradaki kayıtlar kullanılsın mı? Şu anki kayıtların eski klasörde olduğu gibi kalır, oraya kopyalanmaz.', buttons: ['Oradakileri kullan', 'Vazgeç'], defaultId: 0, cancelId: 1});
    if (r.response !== 0) return;
  } else {
    try { if (fs.existsSync(eski)) fs.cpSync(eski, yeni, {recursive: true}) }
    catch (e) { dialog.showMessageBox(win, {type: 'error', title: 'KoloHub', message: 'Kayıtlar yeni klasöre kopyalanamadı.', detail: e.message}); return }
  }
  ayar.veri = yeni; ayarYaz();
  await win.loadURL(neredeydi);
  dialog.showMessageBox(win, {type: 'info', title: 'KoloHub', message: 'Veri klasörü değişti.', detail: `Kayıtlar artık burada:\n${yeni}\n\nEski klasöre dokunulmadı:\n${eski}`});
}
/* eski kurulum bağlantısındaki arama anahtarlarını (TMDB, RAWG, Google Books) alır; GitHub anahtarı kullanılmaz */
async function anahtarlariAl() {
  const m = /[#&]ara=([A-Za-z0-9%_\-+/=]+)/.exec(String(await clipboard.readText() || ''));
  if (!m) { dialog.showMessageBox(win, {type: 'info', title: 'KoloHub', message: 'Panoda kurulum bağlantısı yok.', detail: 'Sitedeki Kurulum ekranından “Bağlantıyı kopyala”ya bas, sonra bu seçeneğe yeniden tıkla.'}); return }
  await win.loadURL(HOME + '#ara=' + m[1]).catch(() => {});
  win.webContents.reload();
}
function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {label: 'KoloHub', submenu: [
      {label: 'Ana ekran', accelerator: 'Alt+Home', click: anaEkran},
      {label: 'Yenile', accelerator: 'F5', click: () => win.webContents.reload()},
      {type: 'separator'},
      {label: 'Veri klasörünü aç', click: () => shell.openPath(veriKoku())},
      {label: 'Veri klasörünü değiştir…', click: klasorDegistir},
      {label: 'Bizim Ev: arama anahtarlarını kurulum bağlantısından al', click: anahtarlariAl},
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

/* ---------- pencere ---------- */
const pencereKaydet = () => { if (win && !win.isDestroyed()) { ayar.pencere = {...win.getNormalBounds(), max: win.isMaximized()}; ayarYaz() } };
async function createWindow() {
  const s = ayar.pencere || {};
  kapaniyor = false;
  win = new BrowserWindow({
    width: s.width || 1280, height: s.height || 860, x: s.x, y: s.y,
    minWidth: 380, minHeight: 520,
    title: 'KoloHub', backgroundColor: '#FCEBD9', autoHideMenuBar: true, show: false,
    webPreferences: {contextIsolation: true, sandbox: true, nodeIntegration: false}
  });
  if (s.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  /* kapanmadan önce son değişikliklerin dosyaya yazılması beklenir */
  win.on('close', e => {
    if (kapaniyor) return;
    e.preventDefault(); kapaniyor = true; pencereKaydet();
    kaydiBitir().finally(() => { if (win && !win.isDestroyed()) win.destroy() });
  });
  win.on('closed', () => { win = null });

  const wc = win.webContents;
  /* uygulamanın dışına çıkan her bağlantı varsayılan tarayıcıda açılır */
  wc.setWindowOpenHandler(({url}) => { if (isWeb(url)) shell.openExternal(url); return {action: 'deny'} });
  wc.on('will-navigate', (e, url) => {
    if (isApp(url)) return;
    e.preventDefault();
    if (isWeb(url)) shell.openExternal(url);
  });
  wc.on('did-finish-load', () => {
    let h = ''; try { h = new URL(wc.getURL()).host } catch {}
    if (wc.getURL().startsWith('app:') && h !== 'hub') { wc.insertCSS(DON_CSS).catch(() => {}); wc.executeJavaScript(DON_JS).catch(() => {}) }
  });
  wc.on('context-menu', (e, p) => {
    const items = [];
    if (p.isEditable) items.push({label: 'Kes', role: 'cut'}, {label: 'Kopyala', role: 'copy'}, {label: 'Yapıştır', role: 'paste'}, {label: 'Tümünü seç', role: 'selectAll'});
    else if (p.selectionText) items.push({label: 'Kopyala', role: 'copy'});
    if (p.linkURL && isWeb(p.linkURL)) items.push({label: 'Bağlantıyı kopyala', click: () => clipboard.writeText(p.linkURL)});
    if (items.length) Menu.buildFromTemplate(items).popup({window: win});
  });

  if (await hazirla()) win.loadURL(HUB);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus() } });
  app.whenReady().then(() => {
    ayarOku();
    protocol.handle('app', appIstegi);
    /* uygulama yalnızca panoya yazmak ister; başka hiçbir izin verilmez */
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'clipboard-sanitized-write'));
    buildMenu();
    createWindow();
    app.on('activate', () => { if (!win) createWindow() });
  });
  app.on('window-all-closed', () => app.quit());
}
