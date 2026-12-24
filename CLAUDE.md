# KoloHub

Duygu ve Can'ın kişisel Windows programı: bir ana ekran ve içine gömülü araçlar. İlk araç Bizim Ev (kitap, film, oyun günlüğü); kalem koleksiyonu ve bütçe gibi araçlar sonra eklenecek.

## Çalışma biçimi

- Kullanıcıyla Türkçe konuş. Yazılıma yeni başlıyor: her adımda önce ne yapacağını ve nedenini sade bir dille anlat, sonra yap, sonra sonucu göster.
- Kayıtlar yalnızca bilgisayarda durur. `veri/` klasörünü asla commit etme, hiçbir yere gönderme.
- GitHub Pages sitesi kapatılacak; yeni özellikleri site için değil program için düşün.

## Yapı

- `index.html`, `css/`, `js/`: Bizim Ev aracı. Derleme adımı yok, düz HTML/CSS/JS. `js/app.js` içindeki `DESK`, programın içinde çalışıldığını gösterir; o zaman okuma ve yazma GitHub yerine `data/…` adreslerine gider.
- `desktop/`: Electron kabuğu. `main.js` `app://hub/` (ana ekran) ve `app://<araç>/` adreslerini sunar; `app://<araç>/data/…` isteklerini veri klasöründeki `<araç>/` alt klasörüne bağlar. Araçlar `main.js` içindeki `ARACLAR` listesinde tanımlıdır.
- `desktop/hub/`: ana ekran sayfası ve araç ikonları.
- `data/`: eski sitenin kayıtları. Program ilk açılışta bunları bir kez GitHub'dan indirir; programın kullandığı kopya `veri/bizim-ev/` altındadır.

## Komutlar (`desktop/` içinde)

- `npm install`: bağımlılıkları kurar (bir kez).
- `npm start`: programı derlemeden açar. `KOLOHUB_VERI=<klasör>` ile başka bir veri klasörü denenebilir.
- `npm run dist`: `desktop/dist/` altına Windows kurulum ve taşınabilir exe dosyalarını üretir.

Yeni araç ekleme adımları README'de.
