> [!WARNING]
> 2.0 sürümü, gerçek BigBlueButton oynatıcısında örnek bir kayıtla, Linux'ta Chromium ile denendi.
> Henüz denenmedi: canlı bir BigBlueButton sunucusu, Windows'ta tarayıcıdan başlatılan indirme, Brave ve
> Edge. Orada bir şey çalışmazsa **Log** altındaki yazıyla
> [sorun bildirin](https://github.com/bugragungoz/bbb-playback-enhancer/issues).

<p align="center"><img src="docs/icon.svg" width="96" alt=""></p>

<h1 align="center">BBB Playback Enhancer</h1>
<p align="center"><b>BigBlueButton kayıtlarını sade bir oynatıcıda izleyin, MP4 olarak kaydedin.</b></p>
<p align="center"><a href="README.md">English</a> | <b>Türkçe</b></p>
<p align="center"><a href="https://github.com/bugragungoz/bbb-playback-enhancer/releases/latest/download/bbb-playback-enhancer.zip"><b>İndir</b></a> · <a href="docs/MANUAL.tr.md">Kullanım kılavuzu</a> · <a href="CHANGELOG.md">Değişiklikler</a></p>

![Kontrol çubuğu ve hız menüsü açık bir kayıt](docs/screenshot-player.png)

Bu tarayıcı eklentisi, BigBlueButton kaydının oynadığı sayfayı değiştirir: slaytlar pencereyi doldurur,
denetimler tek çubukta toplanır. `/playback/presentation/` içeren adreslerde çalışır. Oynatıcı her
sistemde çalışır, indirme için Windows gerekir. Giriş isteyen kayıtlar oynatılır ama indirilemez.

## Özellikler

- **Sahne:** Slaytlar ya da ekran paylaşımı pencereyi doldurur; kameralar ve sohbet gizlenir.
- **Hız:** Çubuktan ya da klavyeden 0.25x - 16x.
- **Klavye:** Oynatma, 10 saniye atlama, ses, hız, sessize alma ve tam ekranın birer tuşu vardır.
- **İndirme:** Slaytı, ekran paylaşımını ve sesi 1080p, 720p ya da 480p MP4 yapar; kamera eklenmez.
- **Sıra:** Birden fazla bağlantı ya da `.txt` dosyası alır; bir kaydın hatası diğerlerini durdurmaz.
- **Arka plan:** Eklenti penceresini kapatınca indirme sürer.
- **Temalar:** Oynatıcı ve eklenti penceresi için koyu ve açık 33 tema.

![Kaydı başlatma, ileri atlama, 1.5x hızı seçme ve ekran paylaşımına geçme](docs/demo-player.gif)

| İndirme sırası | Ayarlar, Nord temasıyla |
|---|---|
| ![Üç bağlantı, kalite seçimi ve ikinci kaydın ilerlemesi](docs/screenshot-download.png) | ![Tema ayarı](docs/screenshot-settings.png) |

## Kurulum

1. ZIP dosyasını [indirin](https://github.com/bugragungoz/bbb-playback-enhancer/releases/latest/download/bbb-playback-enhancer.zip)
   ve yeri değişmeyecek bir klasöre çıkarın.
2. `chrome://extensions` sayfasını açın, **Geliştirici modu**nu etkinleştirin.
3. **Paketlenmemiş öğe yükle** ile çıkardığınız klasörü, içinde `manifest.json` olanı seçin. Oynatıcı
   artık çalışır. Kaynak kodu indirdiyseniz içindeki `extension` klasörünü seçin.
4. İndirme için [Python 3.10 ya da yenisini](https://www.python.org/downloads/) **Add python.exe to
   PATH** işaretliyken kurun.
5. `host\bbb_dl_setup.bat` dosyasını çalıştırın. [bbb-dl](https://github.com/C0D3D3V/bbb-dl), kullandığı
   tarayıcı ve ffmpeg kurulur. Yönetici izni istemez.

Videolar `C:\croxz` klasörüne kaydedilir. Klasörü taşırsanız eklentiyi yeniden yükleyin ve
kurulumu yeniden çalıştırın.

## Nasıl yapıldı

Kodu, testleri ve metinleri, Buğra Güngöz'ün isteğiyle, Claude Code kullanılarak yapay zeka yazdı.
İndirmeyi C0D3D3V'nin [bbb-dl](https://github.com/C0D3D3V/bbb-dl) aracı yapar; o da
[ffmpeg](https://ffmpeg.org) ve [Playwright](https://playwright.dev) kullanır. Onlara ve bu projenin
bağlantılı olmadığı [BigBlueButton](https://bigbluebutton.org)'a teşekkürler.

## Lisans

[MIT](LICENSE)
