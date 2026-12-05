# Wetterstations-Dashboard

**Self-hosted Live-Wetter-Dashboard** für eine WeatherDisplay-(WDL)-Datenquelle.
Reines HTML/CSS/JS ohne Build-Prozess, ohne CDN, ohne Tracking – alle
Stationsdaten und Beschriftungen sind über **`config.yaml`** konfigurierbar.

> **Abgrenzung:** Dies ist **keine** vollwertige Wetterstationssoftware, sondern
> nur ein **Frontend** für die Messdaten von
> [Weather Display](https://weather-display.com). Das Erfassen, Speichern und
> Verwalten der Messdaten sowie der Betrieb der Station selbst laufen
> ausschließlich über Weather Display – dieses Projekt liest nur die
> `clientraw*.txt`-Dateien, die Weather Display schreibt, und stellt sie dar.
> Ohne Weather Display auf dem Server gibt es keine Daten.

| | |
|---|---|
| **Live (Beispiel)** | <http://wx.oe3gwu.hamip.at/> |
| **Teilebar mit Sprache/Theme** | `?lang=de\|en` und `?theme=dark\|light`, z. B. <http://wx.oe3gwu.hamip.at/?lang=en&theme=light> |
| **APRS (Beispiel)** | [OE3GWU-13 auf aprs.fi](https://aprs.fi/#!z=11&call=a/OE3GWU-13&timerange=3600&tail=3600) |

| Dark Mode, Deutsch | Dark Mode, English |
|:---:|:---:|
| ![Dark, Deutsch](screenshots/dashboard-de-dark.png) | ![Dark, English](screenshots/dashboard-en-dark.png) |
| Light Mode, Deutsch | Light Mode, English |
|:---:|:---:|
| ![Light, Deutsch](screenshots/dashboard-de-light.png) | ![Light, English](screenshots/dashboard-en-light.png) |
| *Sparkline-Hover: Uhrzeit + Temperatur* | *per `?lang=en` umgeschaltet* |

---

## Inhaltsverzeichnis

1. [Features](#features)
2. [Konfiguration (config.yaml)](#konfiguration-configyaml)
3. [Technik & Architektur](#technik--architektur)
4. [Dateistruktur](#dateistruktur)
5. [Datenquelle & Datenformat (WDL)](#datenquelle--datenformat-wdl)
6. [Aktualisierungs- & Fehlerverhalten](#aktualisierungs--fehlerverhalten)
7. [Sparkline & Hover](#sparkline--hover)
8. [Sonne & Mond](#sonne--mond)
9. [Strahlung](#strahlung)
10. [Beaufort-Skala](#beaufort-skala)
11. [Internationalisierung (DE/EN)](#internationalisierung-deen)
12. [Themes (Dark/Light)](#themes-darklight)
13. [Deployment](#deployment)
14. [Tests](#tests)
15. [Lizenzen & Danksagungen](#lizenzen--danksagungen)
16. [Historie](#historie)

---

## Features

- **Live-Daten** direkt aus den WeatherDisplay-Dateien (`clientraw*.txt`) via `fetch()` + `Last-Modified`-Vergleich – der Abfragetakt ist konfigurierbar (`ui.refreshSec`).
- **Voll konfigurierbar über `config.yaml`**: Stationsname, Subtitle-Ortzeile, `<title>`, Meta-Description, Koordinaten, Höhe, QTH-Grid, Callsign, APRS-Link, Zeitzone, Standard-Sprache/-Theme, Polling-Intervall und Dateinamen. Details in [Konfiguration](#konfiguration-configyaml).
- **Aktuelle Bedingungen** im Hero-Bereich: Temperatur, Wetterzustand, H/L-Tagestempel, gefühlt, Taupunkt – rechts daneben die 60-Minuten-Sparkline. Die früheren vier Stat-Blöcke (Wind, Luftdruck, Luftfeuchte, Sonnenstrahlung) wurden entfernt, da ihre Werte in den KPI-Karten redundant waren.
- **60-Minuten-Sparkline** (1-Minuten-Werte) mit Hover-Tooltip, der **pixelidentisch zu den Chart.js-Tooltips** gestylt ist (Titel = Uhrzeit, Body = Temperatur, gleicher Hintergrund/Radius/Abstand, am Canvasrand geklemmt).
- **KPI-Karten**: Wind (mit Kompass und Pfeil, der *aus* Windrichtung zeigt, Beaufort), Luftdruck (Tendenz, Δ 60 Min, Tagemin/Max, Abweichung von 1013,25 hPa), Luftfeuchte (Taupunkt, gefühlt, Nebel-/Sättigungshinweis), Niederschlag (Tag/Monat/Jahr, Rate, Max. Rate), Beta- & Gammastrahlung (aktueller Wert, 24-h-Min/Max/Ø/Stand – erscheint nur bei verfügbaren Daten), Sonnenstrahlung (aktueller UV-Index, Kategorie, W/m², Sonnenstunden, Monats-UV-Max, Einordnung nach UV-Stufe). Die Kartennamen decken sich mit den 24-h-Chart-Titeln. Sechs Karten, die Reihe umbrechen: weit 3+3, mittel 2+2+2, schmal einspaltig.
- **Chart.js-Diagramme**: vier einzelne 24-h-Charts (Temperatur, Luftdruck, Beta- & Gammastrahlung, Sonnenstrahlung) plus Tagesübersicht 31 Tage + heute – als Temperatur-Ansicht (Tagesmax/-min als Linien, Regen als Balken, letzter Punkt = heute mit Live-Werten ergänzt) oder per Umschalter als **Strahlungs-Ansicht** (31-tägige Dosisrate, Tagesmax/-min als Linien).
- **Sonne & Mond**: 3D-Hemisphäre (Sonnenstandsbild) mit echtem Sonnen- und Mondverlauf aus Azimut/Höhe (Höhenkreise 30°/60°, Positionspunkt an der zurückgelegt/verbleibend-Grenze), Auf-/Untergang, Tages- und Nachtlänge, Sonnen- und Mondhöhe; nach dem Untergang jeweils der nächste Lauf als gestrichelte Prediction; Mondphase mit korrekter Terminator-Geometrie (SVG), Beleuchtungsgrad, Mondauf-/untergang – berechnet über die in `config.yaml` hinterlegten Koordinaten.
- **Strahlung** (DE) / **Radiation** (EN): Dosisrate in µSv/h, 24-h-Chart im gleichen Stil wie die anderen 24-h-Charts (einheitliche Linie + vertikales Fill), in Lime – bewusst nicht klassisches Wx-Farbschema; eigenes Datenfile (`data.files.rad`), ein Eintrag pro 10 Minuten, Karte erscheint nur bei verfügbaren Daten.
- **Rekorde** (Monat/Jahr/Gesamt): 14 WDL-Kategorien inkl. Datum (bei Böen und Ø-Wind mit Windrichtung) plus die 31-tägigen Strahlungs-Rekorde Max./Min. Dosisrate (aus `data.files.rad31`, unabhängig vom gewählten Zeitraum).
- **Zweisprachig**: Deutsch (de-AT) und Englisch (en-GB) über Segment-Button im Header; inkl. **lokalisierter Zahlen-/Datumsformate** (`1 023,7` ↔ `1,023.7`), Kompass- und Kuppelbeschriftung (N/O/S/W ↔ N/E/S/W), Koordinaten (°O ↔ °E), „m ü. A.“ ↔ „m ASL“.
- **Dark/Light-Theme** mit Toggle, CSS-Variablen pro Theme, Standard per Config (`ui.defaultTheme`).
- **Vollständig self-hosted**: keine externen Requests, kein CDN, keine Schriftarten-Downloads, kein Tracking. APRS-Verweis ist ein reiner Klick-Link. Favicon ist eine Inline-Data-URI.
- **Kein Build-Prozess**: reines HTML/CSS/JS (ES2020) + zwei lokal eingebundene Libraries.

## Konfiguration (config.yaml)

Alle stationsbezogenen Daten und UI-Optionen liegen in **`config.yaml`** im
Web-Root. Die Seite lädt sie beim Start (`js/config.js`), ein minimaler
YAML-Parser (Maps, Strings, Zahlen, true/false, Kommentare) reicht dafür aus –
keine Abhängigkeit.

- **`config.example.yaml`** ist die kommentierte Vorlage und wird ins Repository committet.
- **`config.yaml`** (die echte Konfiguration) ist über `.gitignore` vom
  Repository ausgeschlossen und bleibt auf dem Server bzw. lokal. Sie enthält
  keine Passwörter – die Seite liest ausschließlich die lokalen WDL-Dateien.
- Fehlt `config.yaml` oder ist sie ungültig, fallen alle Werte auf generische
  Defaults in `js/config.js` zurück, und ein Hinweis-Banner erscheint oben.

| Schlüssel | Bedeutung |
|---|---|
| `station.name.de` / `.en` | Header-Titel (H1), pro Sprache |
| `station.location` | Ortzeile im Subtitle – als **String** identisch in DE/EN (empfohlen, Ortsnamen werden nicht übersetzt) oder als Map `{de: …, en: …}` |
| `station.lat`, `station.lon` | Koordinaten (dezimal) – für Sonne/Mond und Footer |
| `station.elev` | Höhe in Metern (Subtitle) |
| `station.grid` | QTH-Locator (Maidenhead), leer = Segment weglassen |
| `station.callsign` | Meldekennung (Subtitle), leer = APRS-Segment weglassen |
| `station.aprsUrl` | APRS-Detail-Link (aprs.fi), leer = Link weglassen |
| `station.tz` | IANA-Zeitzone – WDL-Zeitstempel (UTC) werden dorthin umgerechnet |
| `meta.title.de` / `.en` | `<title>` der Seite, pro Sprache |
| `meta.description.de` / `.en` | `<meta name="description">`, pro Sprache |
| `ui.defaultLang` | Fallback-Sprache (`de`\|`en`); `?lang=` und Browser-Speicher gehen vor |
| `ui.defaultTheme` | Fallback-Theme (`dark`\|`light`); `?theme=` und Browser-Speicher gehen vor |
| `ui.refreshSec` | Polling-Intervall in Sekunden (min. 10) |
| `data.files.cr/crh/crd/cre` | Dateinamen der vier WDL-Dateien |
| `data.files.rad` | Strahlung (µSv/h), 1 Zeile pro 10 min: `JJJJ-MM-TT HH:MM:SS,Wert` – leer lassen = 24-h-Karte & KPI-Dashlet aus |
| `data.files.rad31` | 31-Tage-Übersicht Dosisrate, 1 Zeile pro Tag: `JJJJ-MM-TT,Max,Min` – leer lassen = Übersichts-Modus „Strahlung“ ohne Daten |

Leere Segmente im Subtitle werden weggelassen; leere Koordinaten lassen auch
die Footer-Zeile samt Trenner verschwinden.

## Technik & Architektur

- **Vanilla JavaScript (ES2020)**, kein Framework, kein Build-Tool, kein Paket-Manager.
- **Chart.js 4.4.9** (UMD, MIT) für die drei Diagramme.
- **SunCalc 1.9.0** (ISC) für Sonnen-/Mondposition, -zeiten und Mondphase.
- Beide Libraries sind unter `vendor/` **lokal** abgelegt – die Seite funktioniert unabhängig von externen Diensten.
- **Konfiguration**: `js/config.js` (YAML-Subset-Parser + Deep-Merge auf Defaults), `js/app.js` übernimmt sie per `applyConfig()` in `STATION`/`TZ`/`CFG` – vor dem ersten Render.
- **State** ist ein einziges Objekt (`state` in `js/app.js`): rohe Textpuffer, geparstes Datenmodell, Chart-Instanzen, Sprache, OK-Flag.
- **Rendering** ist strikt getrennt: `parse*()`-Funktionen (pure, unit-testbar) → `state.data` → `renderAll()` → Teil-Renderer (`renderBrand`, `renderHero`, `renderKpis`, `renderCharts`, `renderSunMoon`, `renderRecords`).
- **Zeitstempel**: WeatherDisplay schreibt serverseitig in **UTC** (Systemzeit des Servers). Alle Formattierung läuft über `Intl.DateTimeFormat` mit `timeZone` aus der Config, unabhängig von der Browser-Zone des Besuchers.
- **Responsive**: CSS-Grid, ab ~1240 px volle Breite, darunter gestaffelte Karten; Sparkline wird bei Window-Resize neu gezeichnet (150 ms-Debounce).

## Dateistruktur

```
weatherstation/
├── README.md                     ← dieses Dokument
├── index.html                    ← DOM-Struktur (inkl. data-i18n-Attribute)
├── config.example.yaml           ← kommentierte Config-Vorlage (committed)
├── config.yaml                   ← ECHTE Config (NOT committed, .gitignore)
├── css/
│   └── dashboard.css             ← Layout, CSS-Variablen für beide Themes
├── js/
│   ├── config.js                 ← YAML-Parser, Defaults, Config-Loader
│   └── app.js                    ← Parser, i18n-Wörterbuch, Renderer, Events
├── vendor/
│   ├── chart.umd.min.js          ← Chart.js 4.4.9 (MIT)
│   └── suncalc.js                ← SunCalc 1.9.0 (ISC)
├── screenshots/
│   ├── dashboard-de-dark.png
│   ├── dashboard-de-light.png
│   ├── dashboard-en-dark.png
│   └── dashboard-en-light.png
└── test/
    ├── test.js                   ← Node-Testsuite (115 Tests) gegen Daten-Snapshots
    ├── clientrawcr.txt           ← Snapshot von clientraw.txt        (177 Felder)
    ├── clientrawhour.txt         ← Snapshot von clientrawhour.txt    (480+ Felder)
    ├── clientrawcrd.txt          ← Snapshot von clientrawdaily.txt   (232+ Felder)
    └── clientrawcrx.txt          ← Snapshot von clientrawextra.txt   (768 Felder)
```

## Datenquelle & Datenformat (WDL)

WeatherDisplay schreibt vier Textdateien mit **weißraum-getrennten** Feldern.
Im Web-Root werden die vier Dateinamen als **Symbolic Links** dorthin gelegt
(siehe [Deployment](#deployment)); die Dateinamen selbst sind in `config.yaml`
unter `data.files` konfigurierbar.

Wichtige Format-Regeln, die der Parser (`js/app.js`) handhabt:

- Platzhalter `-` bedeutet *keine Messung* und wird zu `0` normalisiert; `null`-Logik in `num()`.
- Ein WDL-**Record** ist ein 6-Tupel: `Wert HH MM DD MM YYYY` (UTC).
  `0.0 00 00 00 00 0000` = Rekord bisher nicht erreicht.
- Alle Zeitstempel sind **UTC**.

### `clientraw.txt` – aktuelle Werte (min. Länge 170)

| Index | Feld | Beispiel | Verwendung |
|---:|---|---|---|
| 1 | Ø Wind (1 Min), km/h | 1,9 | KPI |
| 2 | Wind jetzt, km/h | 3,0 | KPI groß |
| 3 | Windrichtung jetzt, ° | 27 | Kompass-Pfeil |
| 4 | **Temperatur, °C** | −3,7 | Hero groß, Sparkline-Endpunkt |
| 5 | **Luftfeuchte, %** | 99 | KPI groß |
| 6 | **Luftdruck, hPa** | 1024,0 | KPI groß |
| 7 | Regen heute, mm | 0,5 | KPI groß |
| 8 | Regen Monat, mm | 0,8 | KPI |
| 9 | Regen Jahr, mm | 527,2 | KPI |
| 10 | Regenrate, mm/h | 0,0 | KPI |
| 11 | Max. Regenrate, mm/h | 10,0 | KPI |
| 44 | Windchill, °C | −6,5 | – |
| 46 | Tages-Temperaturmax, °C | 3,0 | Hero (↑) |
| 47 | Tages-Temperaturmin, °C | −3,7 | Hero (↓) |
| 49 | Wetterzustand (WDL-String) | `Dry` | Hero (übersetzt) |
| 71 | Tages-Böenmax, km/h | 8,0 | KPI (Max heute) |
| 72 | Taupunkt, °C | −3,9 | Hero, KPI |
| 79 | **UV-Index** | 0,0 | KPI (Sonnenstrahlung) groß |
| 112 | Heat Index, °C | – | – |
| 113 | Tages-Windmax (Ø), km/h | 5,5 | KPI |
| 117 | Windrichtung Ø (1 Min), ° | 16 | KPI-Sub |
| 127 | Sonnenstrahlung, W/m² | 0 | KPI (Sonnenstrahlung) |
| 130 | Gefühlt, °C | −6,5 | Hero |
| 131 | Tages-Luftdruckmax, hPa | 1025,1 | KPI |
| 132 | Tages-Luftdruckmin, hPa | 1023,7 | KPI |
| 135 | Böenmax-Zeit, „HH:MM“ (UTC) | 16:23 | – |
| 140 | Böe jetzt, km/h | 3,0 | KPI |
| 143 | Temperatur-Trend | – | – |
| 144 | Feuchte-Trend | – | – |
| 158 | **Ø Wind (10 Min), km/h** | 2,5 | Beaufort (die Skala ist für 10-Min-Mittel definiert) |
| 163/164 | Feuchte Tagesmax/−min, % | 99 | KPI |

### `clientrawhour.txt` – letzte 60 Minuten, je Serie 60 Werte (min. Länge 480)

| Start | Serie |
|---:|---|
| 1 | Windgeschwindigkeit (1-Min-Werte) |
| 61 | Böen |
| 121 | Windrichtung |
| 181 | **Temperatur** (→ Sparkline; Index 59 = „jetzt“, Tooltip-Zeit = jetzt − (59−i) Min) |
| 241 | Luftfeuchte |
| 301 | Luftdruck |
| 421 | Sonnenstrahlung |

### `clientrawdaily.txt` – 31 Tage (ältester … gestern; heute fehlt, wird mit Live-Wert ergänzt) (min. Länge 232)

| Start | Serie |
|---:|---|
| 1 | Tages-Temperaturmax (31 Werte) |
| 32 | Tages-Temperaturmin (31 Werte) |
| 63 | Tages-Regen, mm (31 Werte) |

### `clientrawextra.txt` – 24-h-Serien, Sonnenstunden, Rekorde, Version (min. Länge 700)

| Bereich | Inhalt |
|---|---|
| 21–40 + 566–569 | Temperatur 24 h (20 Werte + letzte 4 Stunden) |
| 439–458 + 574–577 | Luftdruck 24 h |
| 459–478 + 578–581 | dazugehörige UTC-Zeitstempel „HH:MM“ |
| 491–510 + 582–585 | Sonnenstrahlung 24 h |
| 61 … | Rekorde **Monat** (14 × 6 Felder) |
| 187 … | Rekorde **Jahr** |
| 313 … | Rekorde **Gesamt** |
| 660 / 672 / 684 | Rekord: Max. Sonnenstrahlung (Monat/Jahr/Gesamt) |
| 666 / 678 / 690 | Rekord: Max. UV-Index (Sonnenstrahlungs-Record + 6) |
| 729 / 741 / 753 | Rekord: Max. Taupunkt |
| 735 / 747 / 759 | Rekord: Min. Taupunkt |
| 696 | Sonnenstunden heute |
| 767 | Version-Tag, z. B. `!!EWD_console_22.5!!` |

**Rekord-Offsets** (relativ zum jeweiligen Start 61/187/313): 0 TempMax, 6 TempMin,
12 Böenmax (+78 Richtung), 18 Regenrate, 24 Druckmin, 30 Druckmax, 36 Regen Tag,
42 Regen Stunde, 48 Ø-Windmax (+84 Richtung), 72 Windchill-Min – jeweils
`Wert HH MM DD MM YYYY`.

## Aktualisierungs- & Fehlerverhalten

- `refresh()` im Takt von `ui.refreshSec` (außerdem bei `visibilitychange`, sobald das Tab wieder sichtbar ist).
- Alle vier Dateien werden parallel per `fetch()` geladen; erst wenn sich ein `Last-Modified`-Text geändert hat, wird neu geparst und gerendert (sonst nur Footer-Zeit aktualisieren) – spart CPU beim Polling.
- Bei **Fehler** (Datei nicht erreichbar, unerwartetes Format): Status-Banner mit Ursache erscheint oben, der Live-Punkt wird rot, **letzte gültige Werte bleiben angezeigt** (falls vorhanden).
- Fehlt **config.yaml**: generische Defaults + Hinweis-Banner oben.
- Plausibilitätsprüfung: `clientraw.txt` ≥ 170, `clientrawhour.txt` ≥ 480, `clientrawdaily.txt` ≥ 232, `clientrawextra.txt` ≥ 700 Felder.

## Sparkline & Hover

- 60 × 1-Minuten-Temperaturwerte, Index 59 = „jetzt“.
- Hover: **Punkt-Marker** wie Chart.js `pointHover` + **2-zeiliger Tooltip** (fett: `HH:MM`, darunter `−3,5 °C`), exakt die Chart.js-Tooltip-Stile (`--tip-bg`/`--tip-text`, Radius 8 px, Padding 10 px, kein Rahmen), an den Canvasrändern geklemmt. Bewusst **ohne** Crosshair-Linie.
- Lücke im Signal (null-Werte): Tooltip springt auf den nächstliegenden gültigen Wert.

## Sonne & Mond

- SunCalc liefert Position, Zeiten und Mondbeleuchtung für die Koordinaten aus `config.yaml`.
- **3D-Hemisphäre** (SVG, klassisches Sonnenstandsbild): der Sonnenverlauf wird aus den echten SunCalc-Positionen (Azimut + Höhe) abgetastet und stereografisch projiziert (Standpunkt Zenit, schräge Ansicht) – man sieht direkt, wie hoch die Sonne über dem Horizont steht. Gitter: Höhenkreise 30°/60°, Azimut-Linien alle 45°, Himmelsrichtungen N/O/S/W.
- **Sonnenpfad** (gold): Ist die Sonne oben, ist der **zurückgelegte** Teil (Aufgang → jetzt) solid und der **verbleibende** Teil (jetzt → Untergang) gestrichelt – die aktuelle Position (leuchtender Punkt) sitzt genau an dieser Grenze. Nach dem Untergang wird der **nächste Lauf** (morgen) komplett gestrichelt als Prediction angezeigt, ohne Punkt. Die aktuelle Sonnenhöhe steht zusätzlich als Zahl („Sonnenhöhe“).
- **Mondpfad** (silber), gleiche Regeln: Ist der Mond oben, zurückgelegter Teil solid, verbleibender Teil gestrichelt, silberner Punkt an der Grenze (nur über dem Horizont sichtbar). Nach dem Monduntergang der **nächste Lauf** komplett gestrichelt als Prediction. Alle Pfade aus den echten SunCalc-Positionen (Auf-/Untergänge via `getMoonTimes`); die aktuelle Mondhöhe steht als Zahl („Mondhöhe“).
- **Layout**: links die 3D-Kuppel mit Legende, rechts die Panels „Sonne“ und „Mond“ mit 2-Spalten-Raster (Auf-/Untergang, Tages- bzw. Nachtlänge; Sonnen-/Mondhöhe als Vollbreiten-Kachel, nur über dem Horizont gefüllt). Responsive: 920 px (Kuppel + Sonne nebeneinander, Mond darunter), 640 px (einspaltig).
- Legende unter der Kuppel: gold = Sonne, silber = Mond (pro Sprache).
- **Mondphase-Name** (aus `phase` 0…1 und `fraction` 0…1, Grenzwerte bewusst großzügig, um Sprünge zu vermeiden):

  | Bedingung | DE | EN |
  |---|---|---|
  | fraction < 0,04 | Neumond | New Moon |
  | phase < 0,23 | Zunehmende Sichel | Waxing Crescent |
  | phase < 0,27 | Erstes Viertel | First Quarter |
  | phase < 0,48 | Zunehmender Mond | Waxing Gibbous |
  | phase < 0,52 | Vollmond | Full Moon |
  | phase < 0,73 | Abnehmender Mond | Waning Gibbous |
  | phase < 0,77 | Letztes Viertel | Last Quarter |
  | sonst | Abnehmende Sichel | Waning Crescent |

- Mond-Icon: SVG mit korrekter Terminator-Kurve (Ellipsen-Löschung abhängig von Beleuchtungsgrad und Zunahme/Abnahme).
- Mondauf-/−untergang: `getMoonTimes` für gestern/heute/morgen (UTC-Tage), bevorzugt Ereignisse, die **lokal heute** liegen, sonst das nächstliegende.

## Strahlung

Dosisrate in µSv/h – bewusst mit eigenem Farbkonzept (Lime), da Strahlung kein klassisches Wetterphänomen ist und sich deutlich von der goldenen Sonnenstrahlung abheben soll. Vier Elemente:

- **24-h-Chart „Beta- & Gammastrahlung“** (EN „Beta & gamma radiation“): Dosisrate im gleichen Stil wie die anderen 24-h-Charts (gleiche Tooltip-/Legende-Konventionen, Legende = aktueller Wert mit Farb-Punkt), einheitliche Lime-Linie mit vertikalem Flächen-Fade. Position: Chart-Reihe, direkt unter der Temperatur-Karte.
- **KPI-Dashlet „Beta- & Gammastrahlung“** (5. KPI-Karte, Titel identisch zum 24-h-Chart): aktueller Wert groß, dazu Min/Max/Ø und Stand (Zeitstempel des letzten Eintrags) über 24 h, Fußzeile „Hintergrundstrahlung“.
- **Tagesübersicht, Modus „Strahlung“**: der Übersichts-Karte liegt rechts ein Segment-Umschalter **Temperatur | Strahlung** bei. „Strahlung“ zeigt die 31-tägige Dosisrate als Tagesmax/-min-Linien (Max in Lime, Min in Blau – gleiche Farbwahl-Logik wie die Temperatur-Ansicht), auf derselben 32-Punkte-Achse wie die Temperatur-Ansicht (31 Tage + heute). Ohne Daten erscheint der Hinweis „Noch keine Strahlungsdaten“.
- **Rekorde „Max./Min. Strahlung“**: in der Rekord-Karte angehängt (unabhängig vom Umschalter Monat/Jahr/Gesamt) – Maximum der Tagesmaxima bzw. Minimum der Tagesmina aus `data.files.rad31`, mit Datum, ☢-Icon, 3 Dezimalstellen.

Die Daten kommen aus zwei separaten Files (in dieser Installation `radmon.txt` bzw. `radmon31.txt`):

- `data.files.rad`: eine Zeile pro 10 Minuten, `JJJJ-MM-TT HH:MM:SS,Wert` (Europe/Vienna, µSv/h mit 3 Dezimalstellen).
- `data.files.rad31`: eine Zeile pro Tag, `JJJJ-MM-TT,Max,Min` (Tagesmax/-min in µSv/h, 31 Tage + heute).

Beide Files werden serverseitig per Cron von einem separaten Skript befüllt (Zählrate CPM einer Rad-Monitoring-Station, J305-GM-Röhre, umgerechnet in µSv/h) und liegen außerhalb des WDL-Update-Zyklus. Alle vier Elemente erscheinen erst, sobald gültige Daten lesbar sind; fehlen die Files oder sind sie leer, bleiben sie unsichtbar bzw. der Hinweis steht – ohne Fehlermeldung.

## Beaufort-Skala

Berechnet aus der **10-Minuten-Mittelerung** (Index 158 in `clientraw.txt`) – die Skala ist für 10-Min-Mittel definiert.

| Bft | von km/h | DE | EN |
|---:|---:|---|---|
| 0 | < 0,2 | Ruhig | Calm |
| 1 | < 1,5 | Sehr schwacher Wind | Light air |
| 2 | < 3,3 | Schwacher Wind | Light breeze |
| 3 | < 5,4 | Mäßiger Wind | Gentle breeze |
| 4 | < 7,9 | Frischer Wind | Moderate breeze |
| 5 | < 10,7 | Steifer Wind | Fresh breeze |
| 6 | < 13,8 | Mäßiger Sturm | Strong breeze |
| 7 | < 17,1 | Starker Sturm | Moderate gale |
| 8 | < 20,7 | Orkanartiger Sturm | Strong gale |
| 9 | < 24,4 | Stürmischer Sturm | Storm |
| 10 | < 28,4 | Schwacher Orkan | Violent storm |
| 11 | < 32,6 | Mäßiger Orkan | Whole gale |
| 12 | ≥ 32,6 | Schwerer Orkan | Hurricane |

## Internationalisierung (DE/EN)

- **Wörterbuch** `I18N = { de: {…}, en: {…} }` in `js/app.js`: `strings` (alle UI-Texte inkl. formatierender Funktionen wie `footerStand`), `records` (Rekord-Namen), `condition`, `beaufort`, `dirs`, `uv`, `moon`.
- **Auflösung**: `t(key)` → aktives Sprach-`strings` → aktives Sprach-`records` → Fallback DE → Key selbst (damit fehlende Texte sichtbar bleiben).
- **Statische Elemente** tragen `data-i18n="key"` (Text) bzw. `data-i18n-aria="key"` (aria-label); `applyLang()` füllt sie neu.
- **Stationsbezogene Texte** (Header-H1, Subtitle, `<title>`, Meta-Description, Footer-Koordinaten) kommen aus `config.yaml` und werden in `renderBrand()` bzw. `renderFooter()` pro Sprache gefüllt.
- **Dynamische Texte** (Kompass, Beaufort, Mondphase, Rekorde, Chart-Labels/Tooltips) greifen direkt auf `I18N[state.lang]` zu.
- **Sprachwahl-Priorität**: `?lang=de|en` (URL) → `localStorage["wx-lang"]` → `ui.defaultLang` aus der Config → **Deutsch**.
- **Lokalisierung der Formate**: `de-AT` bzw. `en-GB` über `Intl.NumberFormat`/`DateTimeFormat` mit der Config-Zeitzone. Achte auf den **No-Break-Space** (U+00A0) als Tausendertrennzeichen im de-AT-Format (`1 023,7`).

## Themes (Dark/Light)

- **Standard aus der Config** (`ui.defaultTheme`). Priorität: `?theme=light|dark` → `localStorage["wx-theme"]` → `ui.defaultTheme` → `prefers-color-scheme`.
- Alle Farben sind **CSS-Variablen** (`:root` = Dark, `[data-theme="light"]` = Light); die Chart-Farben lesen per `cssVar()` die live gültigen Werte, Theme-Umschaltung rendert die Charts neu.
- Geteilte Links: `…/?theme=light&lang=en`.

## Deployment

Die Seite ist statisch und läuft auf jedem Web-Server (Apache, nginx, …).
Voraussetzung: die vier WDL-Dateien müssen im Web-Root (oder per Symlink)
unter den in `data.files` konfigurierten Namen erreichbar sein.

**Wichtig:** Die Daten-Dateien im Web-Root sind üblicherweise **Symbolic
Links** in das WeatherDisplay-Installationsverzeichnis – nie mit
`rsync --delete` (oder Äquivalenten) über den Web-Root laufen lassen, das
löscht die Links, und die Seite zeigt 404-Banner, bis sie neu angelegt sind.

Deploy-Workflow (von einem Rechner mit SSH-Zugriff zum Ziel-Server):

```bash
# 1) Änderungen lokal vornehmen (dieses Repo)
# 2) Syntax-Check
node --check js/config.js && node --check js/app.js
# 3) Testsuite
cd test && node test.js && cd ..
# 4) Packen & Upload – config.yaml bleibt dabei AUSSEN
#    (TAR hält nichts von den Symlinks – die sind bewusst nicht dabei)
tar czf /tmp/wx-deploy.tgz index.html css js vendor config.example.yaml
scp /tmp/wx-deploy.tgz root@ZIEL:/tmp/
# 5) Extrahieren OHNE --delete, danach Daten-Symlinks prüfen und ggf. neu anlegen!
ssh root@ZIEL '
  rm -rf /var/www/html/wx.tmp && mkdir /var/www/html/wx.tmp
  tar xzf /tmp/wx-deploy.tgz -C /var/www/html/wx.tmp
  rsync -a /var/www/html/wx.tmp/ /var/www/html/wx/
  rm -rf /var/www/html/wx.tmp /tmp/wx-deploy.tgz
  for f in clientraw.txt clientrawhour.txt clientrawdaily.txt clientrawextra.txt; do
    [ -L /var/www/html/wx/$f ] || ln -sf /Pfad/zum/WeatherDisplay/$f /var/www/html/wx/$f
  done
'
# 6) config.yaml liegt separat im Web-Root (siehe oben) – nicht per rsync --delete löschen!
```

> **Erfahrungswarnung:** Nach jedem Deploy die vier Symlinks und die
> `config.yaml` im Web-Root prüfen. Fehlt die Config, zeigt die Seite
> generische Standardwerte und ein Hinweis-Banner.

> **Caching:** Damit Browser nach einem Deploy keine veralteten
> `index.html`/`js`/`css`-Dateien aus dem Cache liefern, im VHost
> `Cache-Control: no-cache` setzen (Apache: `a2enmod headers`, dann im
> VHost `Header set Cache-Control no-cache` via `<FilesMatch
> "\.(html|js|css|yaml|txt)$">`). Ohne den Header zeigte die Seite nach
> Updates teils alte JS-Dateien in Kombination mit neuem HTML.

## Tests

### Node-Parser-Suite (`test/test.js`, 115 Tests)

Lädt `js/config.js` + `js/app.js` in einer Sandbox (minimale DOM-/Window-Stub),
parst **echte Daten-Snapshots** (Stand 2026-12-04) und prüft:

- alle Feld-Indizes der vier `clientraw*`-Dateien (aktuelle Werte, 60-Min-Serien, 31-Tage, 24-h-Blöcke, Zeitstempel),
- Rekord-Parsing (Monat/Jahr/Gesamt) inkl. Datum und Richtung,
- UTC→lokal-Umrechnung der Chart-Labels (aus der Test-Config auf Europe/Vienna gepinnt),
- Sonnen-/Mondzeiten und -positionen (Plausibilität gegen SunCalc),
- Mondphasen-Namen (Grenzfälle beider Sprachen),
- Beaufort, Kompass, Bedingungsübersetzung, **i18n-Sprachwechsel** (`de-AT` ↔ `en-GB`-Formate),
- **YAML-Parser** (Nested-Maps, Quotes, URLs mit `#`/`&`/`%`, Kommentare, Fehlerfall) und **Config-Deep-Merge** (Defaults bleiben bei Partial-Configs erhalten).

```bash
cd test && node test.js     # → "==== 115 ok, 0 FAIL ===="
```

### Browser-Tests (CDP, headless Chrome)

Die Entwicklung wurde zusätzlich mit Chrome-DevTools-Protokoll-Skripten verifiziert:
19 Checks der Sonnen-/Mond-Kuppel in Mittag-/Morgen-/Nachts-State, 11 Hover-Checks
der Sparkline, 60 i18n/Config-Checks auf der Live-Seite (Sprachwechsel per Klick und
URL, Subtitle aus der Config, Zahlenformate, Chart-Labels/Tooltips, APRS-Link,
Screenshot-Abgleiche in Dark), 14 Checks der Strahlungskarte (Sichtbarkeit,
Titel DE/EN, Legende, Lime-Canvas, Theme-Farben) und 46 Checks des Chart-Umbaus
(KPI-Reihe 3+3/2+2+2/1-Spalte inkl. Beta- & Gammastrahlungs- und
Sonnenstrahlungs-Karte, 4 Charts mit Titel/Legende/Position, Tagesübersicht
Temperatur-|Strahlungs-Modus inkl. Empty-State, Strahlungs-Rekorde, Mobile-Layout). Diese Skripte sind
entwicklungszugehörig und nicht Teil der Auslieferung; bei Änderungen an
`drawSparkline()`, `applyLang()`, `renderBrand()` oder den Chart-Renderern empfiehlt
sich ein kurzer manueller Blick auf Hover-, Sprach- und Moduswechsel in Dark und Light.

## Lizenzen & Danksagungen

| Komponente | Lizenz | Urheber |
|---|---|---|
| Eigenes Dashboard (`index.html`, `css/`, `js/`, `config.example.yaml`) | frei verwendbar, ohne Gewähr | OE3GWU / Rainer Weninger |
| [Chart.js 4.4.9](https://www.chartjs.org/) | MIT | Chart.js Contributors |
| [SunCalc 1.9.0](https://suncalc.org/) | ISC | Vladimir Agafonkin |

Die Website zeigt ausschließlich eigene Stationsdaten; es werden keine personenbezogenen Daten verarbeitet.

Dieses Dashboard wurde 2026 **KI-gestützt entwickelt** (Large Language Model): [SCCH LLM2go](https://www.scch.at), Modell `Qwen/Qwen3.8-27B-FP8`; Code-Reviews, Tests und Betrieb durch OE3GWU. Der Footer der Website trägt denselben Hinweis.

## Historie

| Datum | Ereignis |
|---|---|
| ~2014 | FreshWDL-Frontend von WeatherDisplay (bis 2026 im Einsatz) |
| 2026-12-04 | Kompletter Neuaufbau dieses Dashboards; altes Design als Backup auf dem Server |
| 2026-12-04 | QTH-Locator korrigiert, APRS-Link im Header ergänzt |
| 2026-12-04 | Sparkline-Hover: Chart.js-identischer Tooltip (Punkt + 2-Zeilen-Tooltip, ohne Crosshair) |
| 2026-12-04 | DE/EN-Sprachumschalter inkl. lokalisierter Formate; Dark/Light-Theme (auch als ?theme-URL-Parameter teilbar) |
| 2026-12-04 | Alle Stationsdaten & Beschriftungen nach `config.yaml` ausgelagert (Header, Titel, Meta, Koordinaten, Grid, Callsign, Timezone, Polling) |
| 2026-12-04 | Sonnen-/Mond-Karte: 3D-Hemisphäre (Sonnenstandsbild) mit Sonnen- und Mondpfad + Legende, kompakteres 3-Spalten-Layout; `Cache-Control: no-cache` im Apache-VHost gegen veraltete Caches |
| 2026-12-04 | Pfad-Konvention Sonne/Mond: solid = zurückgelegt (Aufgang → jetzt), gestrichelt = verbleibend + nächster Lauf nach dem Untergang (Prediction), Positionspunkt an der Grenze |
| 2026-12-04 | Sonne-&-Mond-Karte neu angeordnet: Panels „Sonne“/„Mond“ mit 2-Spalten-Raster; Nachtlänge und Mondhöhe (wie Sonnenhöhe) als neue Felder, Höhen als Vollbreiten-Kacheln |
| 2026-12-04 | Footer-Hinweis + README: KI-gestützte Entwicklung (SCCH LLM2go, Modell `Qwen/Qwen3.8-27B-FP8`, scch.at) |
| 2026-12-05 | Umbenennung „UV & Strahlung“ → „Sonnenstrahlung“ (Hero-Stat; DE/EN „Solar radiation“) – Begriff „Strahlung“ für zukünftige Radionsensorik (Geigerzähler) freigehalten; Chart/Legende/Tooltip/Rekord sagen „Luftdruck & Sonnenstrahlung“ bzw. „Sonnenstrahlung“ |
| 2026-12-05 | Neue „Strahlung“/„Radiation“-Karte: 24-h-Dosisrate (µSv/h) mit Lime-Verlaufs-Chart, eigenes Datenfile (`data.files.rad`, 1 Eintrag/10 min, extern per Cron), Karte nur bei verfügbaren Daten sichtbar |
| 2026-12-05 | Chart-Umbau: vier einzelne 24-h-Charts (Temperatur, Luftdruck, Beta- & Gammastrahlung, Sonnenstrahlung); 5. KPI-Dashlet „Strahlung“ mit KPI-Reihen-Umbau (3+2 / 2+2+1 / 1 Spalte); Tagesübersicht mit Umschalter Temperatur \| Strahlung (31-tägige Dosisrate, Tagesmax/-min aus `data.files.rad31`, Empty-State ohne Daten); 24-h-Legende ohne „aktuell“-Präfix |
| 2026-12-05 | Hero: vier Stat-Blöcke entfernt (redundant mit den KPI-Karten) – die 60-Minuten-Sparkline steht nun rechts neben der großen Temperatur; „UV-Index“ als 6. KPI-Dashlet (aktueller UV-Wert, Kategorie, W/m², Sonnenstunden, Monats-UV-Max, Einordnung nach UV-Stufe) – KPI-Reihe 3+3 / 2+2+2 / 1 Spalte |
| 2026-12-05 | Beta-/Gamma-24-h-Chart: horizontaler Altersverlauf auf der Linie entfernt – nun einheitliche Linie + vertikales Fill wie die übrigen 24-h-Charts; Strahlungs-Modus der Tagesübersicht: Tagesmax/-min in zwei Farben (Max Lime, Min Blau – wie die Temperatur-Ansicht) |
| 2026-12-05 | KPI-Dashlets an die Chart-Titel angeglichen: „Strahlung“ → „Beta- & Gammastrahlung“, „UV-Index“ → „Sonnenstrahlung“ (DE/EN), damit Dashlets und 24-h-Graphen denselben Namen tragen; Rekorde um „Max./Min. Strahlung“ ergänzt (31-tägige Dosisrate aus `data.files.rad31`, ☢, unabhängig vom Rekord-Umschalter) |
