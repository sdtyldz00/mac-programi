# Maç Programı (Chrome eklentisi)

Günün futbol maçlarını liglere göre ya da saate göre listeleyen küçük bir Chrome eklentisi.
Türkçe arayüz, Türkiye ligleri öncelikli. Yayın oynatıcısı yoktur; sadece program, skor ve ligin resmî sitesine bağlantı gösterir.

## Kapsam

- **Türkiye:** Trendyol Süper Lig, TFF 1. Lig, TFF 2. Lig, TFF 3. Lig
- **UEFA kupaları:** Şampiyonlar Ligi, Avrupa Ligi, Konferans Ligi
- **Milli takımlar:** Uluslar Ligi, hazırlık maçları, Dünya Kupası ve EURO (eleme dahil)
- **Diğer ülkelerin 1. ligleri:** İngiltere, İspanya, İtalya, Almanya, Fransa, Hollanda, Portekiz, Belçika, İskoçya, Yunanistan, Rusya, Avusturya, İsviçre, Danimarka, Norveç, İsveç, Polonya, Çekya, Ukrayna, Hırvatistan, Sırbistan, Romanya, Macaristan, Bulgaristan, Kıbrıs, İsrail, Brezilya, Arjantin, ABD, Meksika, Japonya, Güney Kore, Çin, Suudi Arabistan, Avustralya, Mısır

Dünyadaki tüm ülkeler değil, yukarıdaki liste. Yeni lig eklemek `popup.js` başındaki `LEAGUES` kataloğuna tek satır eklemektir.

## Veri kaynakları

Kaynaklar sırayla kullanılır:

1. **[fixturedownload.com](https://fixturedownload.com/sport/football)** tüm sezon fikstürü ve biten maç skorları verir. Anahtar gerekmez, tarih sınırı yoktur. Sadece bazı ligleri kapsar (Süper Lig, büyük 5 lig, Hollanda, Portekiz, İskoçya, Avustralya, UEFA kupaları, Uluslar Ligi). Sezon dosyaları 3 saat saklanır.
2. **[API-Football](https://www.api-football.com)** canlı skor, dakika ve bütün diğer ligler için kullanılır. Ücretsiz anahtar gerekir. Ücretsiz plan günde 100 istek verir ve yalnızca dün, bugün ve yarının maçlarına izin verir. Türkiye 1., 2., 3. Lig ve 1. lig kataloğundaki diğer ülkeler bu yüzden yalnızca bu üç gün için görünür.
3. **ESPN ve TheSportsDB** yalnızca yukarıdakiler çalışmazsa yedek olarak devreye girer.

Anahtarı eklentideki ⚙ butonundan girersin. Anahtar yalnızca tarayıcında (`chrome.storage.local`) saklanır, bu depoda yer almaz.

Bilinen sınırlar:

- Türkiye 1., 2. ve 3. Lig için tam sezon fikstürü ücretsiz kaynaklarda yok.
- API-Football lig kimliklerinin Türkiye Süper Lig, UEFA kupaları ve büyük 5 lig dışındaki kısmı doğrulanmadı. Maç satırının üzerine gelince kaynağın verdiği ülke ve lig adı görünür, yanlış bir lig fark edersen `popup.js` içinde ilgili `af:` değerini düzelt.
- Türkiye alt ligleri kimlikle değil, ülke ve lig adıyla (`1. Lig`, `2. Lig`, `3. Lig`) eşleştirilir.
- ESPN bazı bağlantılarda 403 verir. Bu durumda diğer kaynaklar kullanılır.

## Kurulum

1. Bu depoyu indir ya da klonla.
2. Chrome'da `chrome://extensions` sayfasını aç ve "Geliştirici modu"nu aç.
3. "Paketlenmemiş öğe yükle" ile klasörü seç.
4. İstersen ⚙ butonundan API-Football anahtarını gir.

## Telefon uygulaması

`pwa/` klasörü aynı kodu telefonda uygulama gibi çalıştırır. GitHub Actions 3 saatte bir siteyi ve fikstür dosyalarını GitHub Pages'e yayınlar.

1. Depo herkese açık olmalı (ücretsiz planda Pages bunu ister).
2. Settings → Pages → Source: **GitHub Actions**.
3. Actions → "Telefon uygulaması" → **Run workflow**.
4. iPhone'da Safari ile `https://sdtyldz00.github.io/mac-programi/` adresini aç → Paylaş → **Ana Ekrana Ekle**.

API-Football anahtarı ⚙ butonundan telefona ayrıca girilir; yalnızca telefonda saklanır.

## Dosyalar

| Dosya | İş |
|---|---|
| `manifest.json` | Eklenti tanımı ve izinler (`storage`, ESPN, API-Football, fixturedownload) |
| `popup.html`, `popup.css` | Açılır pencere |
| `popup.js` | Lig kataloğu, kaynaklar, önbellek ve arayüz |
