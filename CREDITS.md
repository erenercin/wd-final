# Katkılar ve lisanslar

| Ne | Kaynak | Lisans |
| --- | --- | --- |
| Kampüs haritası: binalar, yollar, alanlar, kapılar (`src/world/data/kampus.json`) | © OpenStreetMap katkıda bulunanlar; "Şile Hikâyeleri" projesinin ürettiği hâliyle kopyalandı | ODbL 1.0, https://www.openstreetmap.org/copyright |
| Arazi yüksekliği (`src/world/data/arazi.json`) | Mapzen / Tilezen "Terrain Tiles" (AWS Open Data), "Şile Hikâyeleri" projesinin işlediği hâliyle | Açık veri, kaynak gösterimi şartıyla: https://github.com/tilezen/joerd/blob/master/docs/attribution.md |
| Bina görünüş tarifleri (`src/world/data/binalar.json`, `meydanlar.json`) | "Şile Hikâyeleri", © 2026 Muhammet Emre Özkan | MIT |

Veriyi bize ders hocası verdi (`sile-hikayeleri-kaynak.zip`). Veri dosyaları olduğu gibi kopyalandı; kampüs bizim kodumuzla
(`src/world/mapdata.js`, `src/world/campus.js`) PSX görünümünde yeniden kuruldu. Dokular, binalar, hoca ve köpek bizim kodla çizildi.

## 3D modeller (`assets/models/`, yükleyici `src/render/models.js`)

| Klasör | Model | Yazar | Lisans | Oyunda |
| --- | --- | --- | --- | --- |
| `karakter2/` | Male Character PS1-Style | vinrax (sketchfab.com/vinrax) | Sketchfab Standard | oyuncu |
| `karakter/` | PSX Style Male Character - Rigged for UE5 | garwiglino1 (sketchfab.com/garwiglino1) | CC BY 4.0 | zombiler (renk çarpılmış) |
| `balta/` | Fire Axe — PSX / PS1 Style Low Poly | youpzdev (sketchfab.com/youpzdev) | CC BY 4.0 | yangın baltası |
| `pompali/` | LOWPOLY - REMINGTON SHOTGUN - PS1/PSX style | Colin.Greenall (sketchfab.com/Colin.Greenall) | CC BY 4.0 | pompalı |
| `agaclar/` | PSX Trees | Gravy Assets (gravyassets.itch.io) | CC0 | bütün ağaçlar |
| `karakter_paketi/` | PSX Characters Pack | Shazly (sketchfab.com/Shazly) | CC BY 4.0 | henüz kullanılmıyor |
| `maden/` | maden dekor seti (`Minas/Models/Mines.fbx`, Blender'da GLB'ye çevrildi → `model.glb`) | bilinmiyor | lisans bilgisi yok: oyun yayınlanmıyor, yalnızca derste hocaya gösteriliyor | varil, sandık, bidon, paslı çit, jeneratör, fener, ilk yardım kutusu |
| `kayalar/` | kaya seti (`rocks/rocks.fbx` → `model.glb`) | bilinmiyor | aynı | yamaç ve duvar dibi kayaları |

Modeller değiştirilmedi; oyunda ölçeklenip PSX malzemesine çevriliyor, kemikleri kodla oynatılıyor (hazır animasyon yok).
İndirilen orijinal dosyalar `assets/models/_orijinal/` altında. "CJ" modeli başka bir oyunun karakteri olduğu için kullanılmadı. Yayına alınırsa önce `maden/` ve `kayalar/` lisansları bulunmalı ya da çıkarılmalı.

## 2D sürüm (kampus2d)
- Ninja Adventure Asset Pack — Pixel-Boy & AAA (CC0), https://pixel-boy.itch.io/ninja-adventure-asset-pack — karolar, karakterler, canavarlar, portreler.
- Pixelify Sans — The Pixelify Sans Project Authors (SIL OFL 1.1).
- Kampüs haritası: © OpenStreetMap katkıda bulunanlar (ODbL), Mapzen Terrain Tiles, "Şile Hikâyeleri" projesi.
