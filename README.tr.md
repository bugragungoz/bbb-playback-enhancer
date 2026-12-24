<p align="center"><img src="docs/icon.svg" width="96" alt=""></p>

<h1 align="center">BBB Playback Enhancer</h1>
<p align="center">BigBlueButton kayıtları için sade bir oynatıcı ve tek tıkla MP4 indirme.</p>
<p align="center"><a href="README.md">English</a> | <b>Türkçe</b> | <a href="CHANGELOG.md">Değişiklikler</a></p>

![Kontrol çubuğu ve hız menüsü açık bir kayıt](docs/player.png)

## Özellikler

<img src="docs/popup.png" width="300" align="right" alt="Eklenti penceresinde indirme sırası">

- **Oynatıcı:** Slayt ya da ekran paylaşımı pencereyi doldurur; ilerleme, ses, hız (0.25x - 16x) ve
  tam ekran tek çubuktadır.
- **İndirme:** Kayıtları 1080p, 720p ya da 480p MP4 olarak kaydeder (slayt, ekran paylaşımı ve ses).
  Birden fazla bağlantı yapıştırabilir ya da `.txt` dosyasından yükleyebilirsiniz.
- **Arka planda çalışma:** Pencereyi kapatmak indirmeyi durdurmaz; bir kaydın hata vermesi sıradaki
  diğerlerini etkilemez.

<br clear="right">

## Kurulum

Oynatıcı Chrome, Brave ve Edge'de her sistemde çalışır. İndirme için Windows ve
[Python 3.10+](https://www.python.org/downloads/) gerekir.

1. Bu repoyu indirin (**Code** > **Download ZIP**) ve kalıcı bir klasöre çıkarın.
2. `chrome://extensions` sayfasında **Geliştirici modu**nu açın, **Paketlenmemiş öğe yükle** ile
   `extension` klasörünü seçin.
3. İndirme için `host\bbb_dl_setup.bat` dosyasını çalıştırın.
   [bbb-dl](https://github.com/C0D3D3V/bbb-dl), kullandığı tarayıcı ve ffmpeg kurulur, indirme
   yardımcısı kullanıcı hesabınıza kaydedilir. Yönetici izni gerekmez.

Videolar `C:\croxz` klasörüne kaydedilir. Klasörü taşırsanız kurulumu yeniden çalıştırın.

## Kısayollar

| Tuş | İşlev |
|---|---|
| `Space` / `K` | Oynat / duraklat |
| `Sol` / `Sağ` | 10 sn geri / ileri |
| `Yukarı` / `Aşağı` | Ses |
| `<` / `>` | Yavaşlat / hızlandır |
| `0` - `9` | Kaydın %0 - %90'ına git |
| `M` | Sesi kapat |
| `F` ya da çift tık | Tam ekran |

## Sınırlar

- Oynatıcıda kamera ve sohbet gizlenir, indirilen videoya kamera eklenmez.
- `/playback/presentation/` içeren adreslerde çalışır. Giriş isteyen kayıtlar oynatılır ama
  indirilemez.

## Geliştirme

`extension/` derleme gerektirmeyen düz JavaScript, `host/` tek bir Python dosyasıdır.

```bash
python -m unittest discover tests
npm install --no-save playwright && node tests/extension.mjs   # Linux
```

## Lisans

[MIT](LICENSE). İndirmeyi C0D3D3V'nin [bbb-dl](https://github.com/C0D3D3V/bbb-dl) aracı yapar. Claude
Code ile geliştirilmiştir. BigBlueButton ile bağlantısı yoktur.
