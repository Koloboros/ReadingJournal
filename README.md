# Bizim Ev

Arkadaşlarla paylaşılan kitap, film ve oyun günlüğü: raflar, yıl özeti, hedef ve pullar, bingo, Keşfet listesi, ev hayvanı ve arkadaşların ev hayvanlarından öneriler.

Site: https://koloboros.github.io/ReadingJournal/

## Nasıl çalışır

- Açılışta "Kimin kitaplığı?" ekranından kendini seçersin; herkes herkesin kitaplığına bakabilir.
- Kitap ekleyip düzenlediğinde değişiklikler bu repoya otomatik commit edilir.
- Kitaplıklar `data/` klasöründe durur:
  - `data/kisiler.json`: kişi listesi
  - `data/kitapliklar/<kisi>.json`: her kişinin kitapları, filmleri, oyunları, hedefleri, bingo kartları ve ev hayvanı
  - `data/kesfet.json`: henüz kimsenin puanlamadığı ortak Keşfet listesi
- Arama anahtarları (TMDB, RAWG, Google Books) repoda durmaz; Kurulum ekranına girilir ve kurulum bağlantısıyla taşınır.

## Kurulum (her cihazda bir kez)

Kayıt yapabilmek için cihazda bir GitHub erişim anahtarı gerekir:

1. GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token
2. Repository access: Only select repositories → ReadingJournal
3. Permissions → Contents: Read and write
4. Sitede **Kurulum** ekranına anahtarı yapıştır.

Arkadaşlar için: Kurulum ekranındaki "Bağlantıyı kopyala" ile bir kurulum bağlantısı gönder; bağlantıyı her cihazda bir kez açmaları yeter. Bağlantıyı yalnızca kitaplığı kullanacak kişilerle paylaş. Bir sorun olursa anahtarı GitHub'dan iptal edip yenisini oluştur; repo geçmişinden her değişiklik geri alınabilir.

## KoloHub (Windows programı)

`desktop/` klasörü **KoloHub**'ı üretir: açılınca bir ana ekran gelir, araçlar orada birer kutu olarak durur. İlk araç Bizim Ev'dir. Program siteyi açmaz: araçların dosyaları exe'nin içindedir, kayıtlar da GitHub'da değil **bilgisayardaki veri klasöründe** durur.

- **İndirme:** GitHub → Actions → "Masaüstü uygulaması" → son başarılı çalıştırma → `KoloHub-Windows`. İçinde kurulum dosyası (`KoloHub-Kurulum-….exe`) ve kurulumsuz çalışan sürüm (`KoloHub-Tasinabilir-….exe`) bulunur.
- **Veri klasörü:** `Videolar\Projeler\Apps\KoloHub\veri`. Program ilk açılışta kendisi oluşturur; yeri menüden (Alt tuşu → KoloHub) değiştirilebilir. İçinde araç başına bir alt klasör vardır. `bizim-ev/` altında düz dosyalar durur: `kisiler.json`, `kitapliklar/<kisi>.json`, `kesfet.json`, `ortak/`, `cocuk/` (çocuk rafı ve kapak fotoğrafları).
- **İlk açılış:** Veri klasöründe Bizim Ev kayıtları yoksa Duygu, Can ve Doğa Lila'nın kitaplıkları bu repodan bir kez indirilir. Bundan sonra program repoya ne okur ne yazar.
- **Araçtan ana ekrana dönüş:** sol alttaki "KoloHub" düğmesi ya da Alt+Home.
- **Arama anahtarları (TMDB, RAWG, Google Books):** Bizim Ev'in altındaki "Arama anahtarları"ndan elle girilir ya da sitedeki kurulum bağlantısı kopyalanıp menüden "Bizim Ev: arama anahtarlarını kurulum bağlantısından al" seçilir.
- **Windows uyarısı:** Dosya imzalı olmadığı için ilk açılışta "Bilgisayarınızı korudu" çıkabilir; "Ek bilgi → Yine de çalıştır" ile açılır.
- **Kendi bilgisayarında derlemek için:** `cd desktop`, `npm install`, `npm run dist` (deneme için `npm start`).

### Yeni araç eklemek

1. Aracın dosyalarını (sayfa, görünüm, kod) repoya koy ve `desktop/package.json` içindeki `extraResources` listesine ekle.
2. `desktop/main.js` içindeki `ARACLAR` listesine bir satır ekle (kimlik, ad, açıklama, klasör).
3. `desktop/hub/ikon/<kimlik>.svg` olarak bir ikon koy.

Araç `app://<kimlik>/` adresinden açılır; `data/…` adreslerine yaptığı okuma (GET) ve yazma (PUT) istekleri veri klasöründeki `<kimlik>/` alt klasörüne gider.

Bizim Ev'in sitesi ile programdaki hali aynı kodu kullanır; kod `app://` adresinden açıldığını görünce GitHub yerine veri klasörünü kullanır (`js/app.js` içinde `DESK`).
