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

## Masaüstü uygulaması (Windows)

`desktop/` klasörü uygulamayı bir Windows programına çevirir. Program siteyi açmaz: uygulamanın dosyaları (`index.html`, `css/`, `js/`) exe'nin içindedir, kayıtlar da GitHub'da değil **bilgisayardaki veri klasöründe** durur.

- **İndirme:** GitHub → Actions → "Masaüstü uygulaması" → son başarılı çalıştırma → `BizimEv-Windows`. İçinde kurulum dosyası (`BizimEv-Kurulum-….exe`) ve kurulumsuz çalışan sürüm (`BizimEv-Tasinabilir-….exe`) bulunur.
- **İlk açılış:** Program kayıtların nerede duracağını sorar (Drive ile yedeklemek için Drive klasörünün içinde bir yer seçilebilir), sonra Duygu, Can ve Doğa Lila'nın kitaplıklarını bu repodan bir kez indirir. Bundan sonra repoya ne okur ne yazar.
- **Veri klasörü:** `<seçilen klasör>/bizim-ev/` altında düz dosyalar: `kisiler.json`, `kitapliklar/<kisi>.json`, `kesfet.json`, `ortak/`, `cocuk/` (çocuk rafı ve kapak fotoğrafları). Menüden (Alt tuşu → Bizim Ev) açılır ve değiştirilir.
- **Arama anahtarları (TMDB, RAWG, Google Books):** Uygulamanın altındaki "Arama anahtarları"ndan elle girilir ya da sitedeki kurulum bağlantısı kopyalanıp menüden "Arama anahtarlarını kurulum bağlantısından al" seçilir.
- **Windows uyarısı:** Dosya imzalı olmadığı için ilk açılışta "Bilgisayarınızı korudu" çıkabilir; "Ek bilgi → Yine de çalıştır" ile açılır.
- **Kendi bilgisayarında derlemek için:** `cd desktop`, `npm install`, `npm run dist` (deneme için `npm start`).

Site ile masaüstü programı aynı kodu kullanır; kod `app://` adresinden açıldığını görünce GitHub yerine veri klasörünü kullanır (`js/app.js` içinde `DESK`).
