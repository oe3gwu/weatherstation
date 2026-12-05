/* ============================================================
   Wetterstations-Dashboard
   Datenquelle: WeatherDisplay (WDL) clientraw*.txt
   Stationsdaten & Beschriftung kommen aus config.yaml
   (Loader: js/config.js). Die Werte unten sind generische
   Fallbacks, falls keine config.yaml geladen wird.
   ============================================================ */
"use strict";

/* ------------------------------------------------------------
   Konfiguration
   ------------------------------------------------------------ */
const STATION = {
    name:     { de: "Wetterstation", en: "Weather Station" },
    location: { de: "", en: "" },
    lat: 0,
    lon: 0,
    elev: 0,
    grid: "",
    callsign: "",
    aprsUrl: "",
    tz: "UTC",
    files: {
        cr:  "clientraw.txt",
        crh: "clientrawhour.txt",
        crd: "clientrawdaily.txt",
        cre: "clientrawextra.txt"
    },
    refreshMs: 60000
};

/* Alle Zeitstempel in den WDL-Dateien sind UTC
   (WeatherDisplay nutzt die Server-Systemzeit). */
let TZ = STATION.tz;

/* Meta/UI-Config (aus config.yaml) */
let CFG = WxConfig.current();

/** Wert pro Sprache normalisieren:
    - einfacher String  → in beiden Sprachen gleich
      (z. B. Ortsnamen, die nicht übersetzt werden)
    - Map {de, en}      → so wie angegeben, fehlende Sprache = de-Wert */
function langVal(v, fbDe, fbEn) {
    if (typeof v === "string") return { de: v, en: v };
    if (v && typeof v === "object") return { de: v.de || "", en: v.en || v.de || "" };
    return { de: fbDe, en: fbEn };
}

/** Übernimmt die geladene config.yaml in STATION/TZ/CFG.
    Wird in init() vor dem ersten Render aufgerufen;
    in den Node-Tests explizit. */
function applyConfig() {
    const c = WxConfig.current();
    const s = c.station, u = c.ui;
    // STATION wird MUTIERT (nicht neu zugewiesen), damit bestehende
    // Referenzen (z. B. in Tests) gültig bleiben.
    Object.assign(STATION, {
        name:     langVal(s.name, "Wetterstation", "Weather Station"),
        location: langVal(s.location, "", ""),
        lat: Number(s.lat) || 0,
        lon: Number(s.lon) || 0,
        elev: Number(s.elev) || 0,
        grid:     String(s.grid || ""),
        callsign: String(s.callsign || ""),
        aprsUrl:  String(s.aprsUrl || ""),
        tz:       String(s.tz || "UTC"),
        files:    c.data.files,
        refreshMs: Math.max(10, Number(u.refreshSec) || 60) * 1000
    });
    TZ = STATION.tz;
    CFG = c;
    // TZ kann sich durch die Config ändern → Formatter neu bauen
    FMT = makeFormatters(state.lang);
    clockFmt = makeClockFmt();
}

/* ============================================================
   I18N – Deutsche (de-AT) und Englische Texte
   ============================================================ */
const I18N = {
    de: {
        locale: "de-AT",
        strings: {
            elevUnit: "m ü. A.",
            lonSuffix: "O",
            cE: "O",
            bannerLoading: "Datenquelle wird geladen …",
            bannerError: "Datenquelle nicht erreichbar: ",
            bannerErrorSuffix: " – letzte gültige Werte werden angezeigt.",
            configMissing: "config.yaml nicht gefunden – Standardwerte aktiv. Bitte config.yaml im Web-Root ablegen (Vorlage: config.example.yaml).",
            liveBadgeTitle: sec => "Daten werden alle " + sec + " Sekunden aktualisiert",
            themeToggleAria: "Farbschema umschalten",
            themeToggleTitle: "Hell / Dunkel",
            langToggleAria: "Sprache / Language",
            heroAria: "Aktuelle Wetterbedingungen",
            sparkTitle: "Temperatur · letzte 60 Minuten",
            kpiWind: "Wind",
            kpiBaro: "Luftdruck",
            kpiHum: "Luftfeuchte",
            kpiRain: "Niederschlag",
            kpiRad: "Beta- & Gammastrahlung",
            kpiUv: "Sonnenstrahlung",
            kpiUvAria: "Sonnenstrahlung: aktueller UV-Index, Kategorie, W/m² und Sonnenstunden",
            windAvg1: "Ø 1 Min",
            windGusts: "Böen (1 Min)",
            maxToday: "Max heute",
            beaufortL: "Beaufort",
            windDirSub: "Richtung Ø 1 Min",
            avgDir: "Ø 1 Min: ",
            baroTrendL: "Tendenz",
            baroDeltaL: "Δ 60 Min",
            minToday: "Minimum heute",
            maxToday2: "Maximum heute",
            dewPoint: "Taupunkt",
            feelsLike: "Gefühlt",
            rainUnit: "mm heute",
            rainMonthL: "Monat",
            rainYearL: "Jahr",
            rainRateL: "Regenrate",
            rainRateMaxL: "Max. Rate",
            radMin24: "Min 24 h",
            radMax24: "Max 24 h",
            radAvg24: "Ø 24 h",
            radUpd: "Stand",
            radNote: "Hintergrundstrahlung",
            uvCatL: "Kategorie",
            uvWmL: "W/m²",
            uvSunHrsL: "Sonne",
            uvMaxMthL: "Max. Monat",
            uvNoteLow: "Geringe UV-Belastung",
            uvNoteModerate: "Mäßige UV-Belastung",
            uvNoteHigh: "Hohe UV-Belastung – Sonnenschutz empfohlen",
            uvNoteVHigh: "Sehr hohe UV-Belastung – Sonnenschutz wichtig",
            uvNoteExtreme: "Extremer UV-Index – Sonne meiden",
            chartTemp: "Temperatur",
            chart24h: "letzte 24 Stunden",
            chartBaro: "Luftdruck",
            chartSolar: "Sonnenstrahlung",
            chartDays: "Tageübersicht",
            chartDaysSub: "Tagesmax / Tagesmin & Regen · letzte 31 Tage + heute",
            chartDaysSubRad: "Tagesmax / Tagesmin Dosisrate · letzte 31 Tage + heute",
            ovTemp: "Temperatur",
            ovRad: "Strahlung",
            ovModeAria: "Übersichtsmodus",
            noRadDataL: "Noch keine Strahlungsdaten",
            chartRad: "Beta- & Gammastrahlung",
            chartRadSub: "Dosisrate · letzte 24 Stunden",
            chartRadAria: "Beta- und Gammastrahlung: Dosisrate in µSv/h, letzte 24 Stunden",
            sunMoon: "Sonne & Mond",
            todayL: "heute",
            sunriseL: "Sonnenaufgang",
            sunsetL: "Sonnenuntergang",
            dayLengthL: "Tageslänge",
            nightLengthL: "Nachtlänge",
            sunAltL: "Sonnenhöhe",
            moonAltL: "Mondhöhe",
            legendSun: "Sonne",
            legendMoon: "Mond",
            moonriseL: "Mondaufgang",
            moonsetL: "Monduntergang",
            recordsL: "Rekorde",
            recScopeMonth: "Monat",
            recScopeYear: "Jahr",
            recScopeAll: "Gesamt",
            chartTempAria: "Temperatur letzte 24 Stunden",
            chartBaroAria: "Luftdruck letzte 24 Stunden",
            chartSolarAria: "Sonnenstrahlung letzte 24 Stunden",
            chartDaysAria: "Tageübersicht der letzten 31 Tage",
            sunMoonAria: "Sonne und Mond",
            recordsAria: "Rekorde",
            recScopeAria: "Rekordperiode",
            arcN: "N", arcE: "O", arcS: "S", arcW: "W",
            footerWaiting: "Warte auf Daten …",
            footerCredit: "KI-gestützt entwickelt mit dem SCCH LLM2go (Modell: Qwen/Qwen3.8-27B-FP8) · ",
            footerData: sec => "Daten: WeatherDisplay (WDL) · Polling " + sec + " s",
            feelsL: "gefühlt",
            dewPtL: "Taupunkt",
            gustL: "Böe",
            maxL: "max",
            minL: "min",
            dewShortL: "Tau",
            hSunL: "h Sonne",
            trendConstL: "konstant",
            trendUpL: "steigt",
            trendDownL: "fällt",
            aboveNormalL: "hPa über Normaldruck",
            belowNormalL: "hPa unter Normaldruck",
            fogLikelyL: "Nebel / Sättigung wahrscheinlich",
            highHumL: "Hohe Luftfeuchtigkeit",
            dryAirL: "Trockene Luft",
            normalHumL: "Normale Luftfeuchtigkeit",
            rainTodayL: "Niederschlag heute: ",
            noRainTodayL: "Kein Niederschlag heute",
            legendCurrentL: "aktuell",
            dsTempL: "Temperatur",
            dsBaroL: "Luftdruck",
            dsRadL: "Dosisrate",
            dsSolarL: "Sonnenstrahlung",
            dsRainL: "Regen",
            dsDayMaxL: "Tagesmaximum",
            dsDayMinL: "Tagesminimum",
            tipBaroL: "Luftdruck",
            tipSolarL: "Sonnenstrahlung",
            tipRainL: "Regen",
            todayParenL: "(heute)",
            illuminationL: "Beleuchtung",
            noRecordL: "kein Rekord",
            footerStand: (time, age) => `Stand: ${time} Uhr (lokal) · vor ${age}`,
            dataErrFormat: "Unerwartetes Datenformat (Datei zu kurz)"
        },
        condition: {
            dry: "Trocken", wet: "Feucht", rain: "Regen", drizzle: "Nieselregen",
            snow: "Schneefall", fog: "Nebel", mist: "Nebel", haze: "Trübe",
            sunny: "Sonnig", mostly_sunny: "Überwiegend sonnig",
            partly_cloudy: "Heiter bis wolkig", mostly_cloudy: "Meist bewölkt",
            cloudy: "Bedeckt", overcast: "Bedeckt",
            light_rain: "Leichter Regen", moderate_rain: "Mäßiger Regen", heavy_rain: "Starkregen",
            thunder: "Gewitter", hail: "Hagel", freezing_rain: "Glätte",
            dust: "Staub", sand: "Sand", clear: "Klar"
        },
        beaufort: ["Ruhig", "Sehr schwacher Wind", "Schwacher Wind", "Mäßiger Wind",
            "Frischer Wind", "Steifer Wind", "Mäßiger Sturm", "Starker Sturm",
            "Orkanartiger Sturm", "Stürmischer Sturm", "Schwacher Orkan",
            "Mäßiger Orkan", "Schwerer Orkan"],
        dirs: ["N", "NO", "O", "SO", "S", "SW", "W", "NW"],
        uv: ["niedrig", "mäßig", "hoch", "sehr hoch", "extrem"],
        moon: ["Neumond", "Zunehmende Sichel", "Erstes Viertel", "Zunehmender Mond",
            "Vollmond", "Abnehmender Mond", "Letztes Viertel", "Abnehmende Sichel"],
        records: {
            recTempMax: "Höchsttemperatur", recTempMin: "Tiefsttemperatur",
            recGustMax: "Höchstböe", recRainRateMax: "Max. Regenrate",
            recBaroMin: "Min. Luftdruck", recBaroMax: "Max. Luftdruck",
            recRainDayMax: "Max. Regen (Tag)", recRainHourMax: "Max. Regen (Stunde)",
            recWindAvgMax: "Max. Ø Wind", recChillMin: "Min. Windchill",
            recSolarMax: "Max. Sonnenstrahlung", recUvMax: "Max. UV-Index",
            recDewMax: "Max. Taupunkt", recDewMin: "Min. Taupunkt",
            recRadMax: "Max. Strahlung", recRadMin: "Min. Strahlung"
        }
    },
    en: {
        locale: "en-GB",
        strings: {
            elevUnit: "m ASL",
            lonSuffix: "E",
            cE: "E",
            bannerLoading: "Loading data source …",
            bannerError: "Data source unreachable: ",
            bannerErrorSuffix: " – last valid values are shown.",
            configMissing: "config.yaml not found – using default values. Please place config.yaml in the web root (template: config.example.yaml).",
            liveBadgeTitle: sec => "Data is refreshed every " + sec + " seconds",
            themeToggleAria: "Toggle color scheme",
            themeToggleTitle: "Light / Dark",
            langToggleAria: "Sprache / Language",
            heroAria: "Current weather conditions",
            sparkTitle: "Temperature · last 60 minutes",
            kpiWind: "Wind",
            kpiBaro: "Pressure",
            kpiHum: "Humidity",
            kpiRain: "Rainfall",
            kpiRad: "Beta & gamma radiation",
            kpiUv: "Solar radiation",
            kpiUvAria: "Solar radiation: current UV index, category, W/m² and sunshine hours",
            windAvg1: "Ø 1 min",
            windGusts: "Gusts (1 min)",
            maxToday: "Today max",
            beaufortL: "Beaufort",
            windDirSub: "Direction, 1-min avg",
            avgDir: "1-min avg: ",
            baroTrendL: "Trend",
            baroDeltaL: "Δ 60 min",
            minToday: "Today min",
            maxToday2: "Today max",
            dewPoint: "Dew point",
            feelsLike: "Feels like",
            rainUnit: "mm today",
            rainMonthL: "Month",
            rainYearL: "Year",
            rainRateL: "Rain rate",
            rainRateMaxL: "Max. rate",
            radMin24: "Min 24 h",
            radMax24: "Max 24 h",
            radAvg24: "Avg 24 h",
            radUpd: "Updated",
            radNote: "Background radiation",
            uvCatL: "Category",
            uvWmL: "W/m²",
            uvSunHrsL: "Sunshine",
            uvMaxMthL: "Month max",
            uvNoteLow: "Low UV exposure",
            uvNoteModerate: "Moderate UV exposure",
            uvNoteHigh: "High UV – sun protection recommended",
            uvNoteVHigh: "Very high UV – sun protection important",
            uvNoteExtreme: "Extreme UV – avoid sun exposure",
            chartTemp: "Temperature",
            chart24h: "last 24 hours",
            chartBaro: "Pressure",
            chartSolar: "Solar radiation",
            chartDays: "Daily overview",
            chartDaysSub: "Daily max / min & rain · last 31 days + today",
            chartDaysSubRad: "Daily max / min dose rate · last 31 days + today",
            ovTemp: "Temperature",
            ovRad: "Radiation",
            ovModeAria: "Overview mode",
            noRadDataL: "No radiation data yet",
            chartRad: "Beta & gamma radiation",
            chartRadSub: "Dose rate · last 24 hours",
            chartRadAria: "Beta and gamma radiation: dose rate in µSv/h, last 24 hours",
            sunMoon: "Sun & Moon",
            todayL: "today",
            sunriseL: "Sunrise",
            sunsetL: "Sunset",
            dayLengthL: "Day length",
            nightLengthL: "Night length",
            sunAltL: "Sun elevation",
            moonAltL: "Moon elevation",
            legendSun: "Sun",
            legendMoon: "Moon",
            moonriseL: "Moonrise",
            moonsetL: "Moonset",
            recordsL: "Records",
            recScopeMonth: "Month",
            recScopeYear: "Year",
            recScopeAll: "All time",
            chartTempAria: "Temperature over the last 24 hours",
            chartBaroAria: "Pressure over the last 24 hours",
            chartSolarAria: "Solar radiation over the last 24 hours",
            chartDaysAria: "Daily overview of the last 31 days",
            sunMoonAria: "Sun and Moon",
            recordsAria: "Records",
            recScopeAria: "Record period",
            arcN: "N", arcE: "E", arcS: "S", arcW: "W",
            footerWaiting: "Waiting for data …",
            footerCredit: "AI-assisted development with SCCH LLM2go (model: Qwen/Qwen3.8-27B-FP8) · ",
            footerData: sec => "Data: WeatherDisplay (WDL) · polling every " + sec + " s",
            feelsL: "feels like",
            dewPtL: "dew point",
            gustL: "gust",
            maxL: "max",
            minL: "min",
            dewShortL: "dew",
            hSunL: "h of sun",
            trendConstL: "steady",
            trendUpL: "rising",
            trendDownL: "falling",
            aboveNormalL: "hPa above normal",
            belowNormalL: "hPa below normal",
            fogLikelyL: "Fog / saturation likely",
            highHumL: "High humidity",
            dryAirL: "Dry air",
            normalHumL: "Normal humidity",
            rainTodayL: "Rainfall today: ",
            noRainTodayL: "No rainfall today",
            legendCurrentL: "current",
            dsTempL: "Temperature",
            dsBaroL: "Pressure",
            dsRadL: "Dose rate",
            dsSolarL: "Solar radiation",
            dsRainL: "Rain",
            dsDayMaxL: "Daily max",
            dsDayMinL: "Daily min",
            tipBaroL: "Pressure",
            tipSolarL: "Solar radiation",
            tipRainL: "Rain",
            todayParenL: "(today)",
            illuminationL: "Illumination",
            noRecordL: "no record",
            footerStand: (time, age) => `Updated: ${time} (local) · ${age} ago`,
            dataErrFormat: "Unexpected data format (file too short)"
        },
        condition: {
            dry: "Dry", wet: "Humid", rain: "Rain", drizzle: "Drizzle",
            snow: "Snowfall", fog: "Fog", mist: "Mist", haze: "Haze",
            sunny: "Sunny", mostly_sunny: "Mostly sunny",
            partly_cloudy: "Partly cloudy", mostly_cloudy: "Mostly cloudy",
            cloudy: "Cloudy", overcast: "Overcast",
            light_rain: "Light rain", moderate_rain: "Moderate rain", heavy_rain: "Heavy rain",
            thunder: "Thunderstorm", hail: "Hail", freezing_rain: "Freezing rain",
            dust: "Dust", sand: "Sand", clear: "Clear"
        },
        beaufort: ["Calm", "Light air", "Light breeze", "Gentle breeze",
            "Moderate breeze", "Fresh breeze", "Strong breeze", "Moderate gale",
            "Strong gale", "Storm", "Violent storm",
            "Whole gale", "Hurricane"],
        dirs: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"],
        uv: ["low", "moderate", "high", "very high", "extreme"],
        moon: ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous",
            "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"],
        records: {
            recTempMax: "Highest temperature", recTempMin: "Lowest temperature",
            recGustMax: "Highest gust", recRainRateMax: "Max. rain rate",
            recBaroMin: "Min. pressure", recBaroMax: "Max. pressure",
            recRainDayMax: "Max. rain (day)", recRainHourMax: "Max. rain (hour)",
            recWindAvgMax: "Max. avg. wind", recChillMin: "Min. wind chill",
            recSolarMax: "Max. solar radiation", recUvMax: "Max. UV index",
            recDewMax: "Max. dew point", recDewMin: "Min. dew point",
            recRadMax: "Max. radiation", recRadMin: "Min. radiation"
        }
    }
};

function t(key) {
    const L = I18N[state.lang];
    const v = (L.strings && L.strings[key]) ?? (L.records && L.records[key]) ??
              (I18N.de.strings && I18N.de.strings[key]) ?? (I18N.de.records && I18N.de.records[key]);
    return v != null ? v : key;
}

function makeFormatters(lang) {
    const loc = I18N[lang].locale;
    return {
        hm:   new Intl.DateTimeFormat(loc, { timeZone: TZ, hour: "2-digit", minute: "2-digit" }),
        hms:  new Intl.DateTimeFormat(loc, { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        date: new Intl.DateTimeFormat(loc, { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }),
        dmy:  new Intl.DateTimeFormat(loc, { timeZone: TZ, day: "2-digit", month: "2-digit" }),
        full: new Intl.DateTimeFormat(loc, { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    };
}
let FMT = makeFormatters("de");

function num(arr, i) {
    if (!arr || i < 0 || i >= arr.length) return null;
    const v = parseFloat(arr[i]);
    return Number.isFinite(v) ? v : null;
}
function txt(arr, i) {
    if (!arr || i < 0 || i >= arr.length) return null;
    const v = arr[i];
    return (v && v !== "-") ? v : null;
}
const numFmtCache = {};
function fmtNum(v, d = 1) {
    if (v == null) return "–";
    const key = state.lang + ":" + d;
    let f = numFmtCache[key];
    if (!f) {
        f = new Intl.NumberFormat(I18N[state.lang].locale, { minimumFractionDigits: d, maximumFractionDigits: d });
        numFmtCache[key] = f;
    }
    return f.format(v);
}
function fmtTemp(v, d = 1) { return fmtNum(v, d) + "°"; }
function fmtDur(ms) {
    const m = Math.round(ms / 60000);
    return Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min";
}

/* ------------------------------------------------------------
   Parsing der WDL-Dateien
   ------------------------------------------------------------ */
function splitWdl(text) {
    return text.trim().split(/\s+/).map(t => (t === "-" ? "0" : t));
}

/** WDL-"Record": Wert + HH MM DD MM YYYY (UTC).
    Platzhalter = 0.0 mit Datum 00.00.0000 (noch nie erreicht). */
function parseRecord(arr, i) {
    const v = num(arr, i);
    const hh = parseInt(arr[i + 1], 10) || 0;
    const mi = parseInt(arr[i + 2], 10) || 0;
    const dd = parseInt(arr[i + 3], 10) || 0;
    const mo = parseInt(arr[i + 4], 10) || 0;
    const yy = parseInt(arr[i + 5], 10) || 0;
    if (v == null || (dd === 0 && mo === 0 && yy === 0)) return { value: null, date: null };
    return { value: v, date: new Date(Date.UTC(yy, mo - 1, dd, hh, mi)) };
}

function parseCurrent(cr) {
    return {
        windNow:    num(cr, 2),
        windAvg:    num(cr, 1),
        windAvg10:  num(cr, 158),
        windDir:    num(cr, 3),
        windDirAvg: num(cr, 117),
        gustNow:    num(cr, 140),
        windDayMax: num(cr, 113),
        gustDayMax: num(cr, 71),
        gustDayMaxTime: txt(cr, 135),
        temp:       num(cr, 4),
        tempTrend:  num(cr, 143),
        tempDayHigh:num(cr, 46),
        tempDayLow: num(cr, 47),
        humidity:   num(cr, 5),
        humidityTrend: num(cr, 144),
        humidityDayHigh: num(cr, 163),
        humidityDayLow:  num(cr, 164),
        dew:        num(cr, 72),
        baro:       num(cr, 6),
        baroDayHigh:num(cr, 131),
        baroDayLow: num(cr, 132),
        uv:         num(cr, 79),
        solar:      num(cr, 127),
        feels:      num(cr, 130),
        windChill:  num(cr, 44),
        heatIndex:  num(cr, 112),
        rainDay:    num(cr, 7),
        rainMonth:  num(cr, 8),
        rainYear:   num(cr, 9),
        rainRate:   num(cr, 10),
        rainRateMax:num(cr, 11),
        condition:  txt(cr, 49)
    };
}

function parseHour(crh) {
    const series = (from, n) => {
        const out = [];
        for (let i = 0; i < n; i++) out.push(num(crh, from + i));
        return out;
    };
    return {
        windSpeed: series(1, 60),
        gust:      series(61, 60),
        windDir:   series(121, 60),
        temp:      series(181, 60),
        humidity:  series(241, 60),
        baro:      series(301, 60),
        solar:     series(421, 60)
    };
}

function parseDaily(crd) {
    const series = (from, n) => {
        const out = [];
        for (let i = 0; i < n; i++) out.push(num(crd, from + i));
        return out;
    };
    return {
        tempHigh: series(1, 31),   // ältester … gestern (heute fehlt)
        tempLow:  series(32, 31),
        rain:     series(63, 31)
    };
}

function parseExtra(cre) {
    const two = (a, b) => {
        const out = [];
        for (let i = 0; i < a.length; i++) out.push(a[i]);
        for (let i = 0; i < b.length; i++) out.push(b[i]);
        return out;
    };
    const block20 = from => {
        const out = [];
        for (let i = 0; i < 20; i++) out.push(num(cre, from + i));
        return out;
    };
    const block4 = from => {
        const out = [];
        for (let i = 0; i < 4; i++) out.push(num(cre, from + i));
        return out;
    };
    // Zeitstempel (UTC "HH:MM") zu den 24h-Werten:
    // 20 Werte [459..478] + 4 Werte [578..581] (neuester = letzte Stunde)
    const stamps24 = [];
    for (let i = 0; i < 20; i++) stamps24.push(txt(cre, 459 + i));
    for (let i = 0; i < 4; i++) stamps24.push(txt(cre, 578 + i));
    return {
        temp24:    two(block20(21), block4(566)),
        baro24:    two(block20(439), block4(574)),
        solar24:   two(block20(491), block4(582)),
        stamps24:  stamps24,
        sunHoursToday: num(cre, 696),
        records: {
            month: parseRecords(cre, 61,  660, 729, 735),
            year:  parseRecords(cre, 187, 672, 741, 747),
            all:   parseRecords(cre, 313, 684, 753, 759)
        },
        versionTag: txt(cre, 767)
    };
}

function parseRecords(cre, start, solarIdx, dewHiIdx, dewLoIdx) {
    const R = (off, label, icon, unit, withDir) => {
        const r = parseRecord(cre, start + off);
        const rec = { label, icon, unit, value: r.value, date: r.date };
        if (withDir && r.date) {
            const d = num(cre, start + (withDir));
            rec.dir = (d != null && d > 0 && d < 360) ? d : null;
        }
        return rec;
    };
    return [
        R(0,  "recTempMax", "🌡", "°C"),
        R(6,  "recTempMin", "❄", "°C"),
        R(12, "recGustMax", "💨", "km/h", 78),
        R(18, "recRainRateMax", "🌧", "mm/h"),
        R(24, "recBaroMin", "🌪", "hPa"),
        R(30, "recBaroMax", "🏔", "hPa"),
        R(36, "recRainDayMax", "🌦", "mm"),
        R(42, "recRainHourMax", "⛈", "mm"),
        R(48, "recWindAvgMax", "🍃", "km/h", 84),
        R(72, "recChillMin", "🥶", "°C"),
        (() => { const r = parseRecord(cre, solarIdx); return { label: "recSolarMax", icon: "☀", unit: "W/m²", value: r.value, date: r.date, decimals: 0 }; })(),
        (() => { const r = parseRecord(cre, solarIdx + 6); return { label: "recUvMax", icon: "🕶", unit: "", value: r.value, date: r.date, decimals: 1 }; })(),
        (() => { const r = parseRecord(cre, dewHiIdx);  return { label: "recDewMax", icon: "💧", unit: "°C", value: r.value, date: r.date }; })(),
        (() => { const r = parseRecord(cre, dewLoIdx);  return { label: "recDewMin", icon: "🧊", unit: "°C", value: r.value, date: r.date }; })()
    ];
}

/* ------------------------------------------------------------
   Wetter-Hilfsfunktionen
   ------------------------------------------------------------ */
function conditionName(raw) {
    if (!raw) return "–";
    const key = raw.toLowerCase().replace(/\s+/g, "_");
    const L = I18N[state.lang];
    if (L.condition[key]) return L.condition[key];
    return raw.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function dirDeg2Compass(deg) {
    if (deg == null) return "–";
    return I18N[state.lang].dirs[Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}

const BAUFORT_LIMITS = [0.2, 1.5, 3.3, 5.4, 7.9, 10.7, 13.8, 17.1, 20.7, 24.4, 28.4, 32.6, Infinity];
function beaufort(kmh) {
    const names = I18N[state.lang].beaufort;
    if (kmh == null) return { b: null, name: "–" };
    for (let i = 0; i < BAUFORT_LIMITS.length; i++)
        if (kmh < BAUFORT_LIMITS[i] + 1e-9) return { b: i, name: names[i] };
    return { b: 12, name: names[12] };
}

function uvCategory(uv) {
    if (uv == null) return "–";
    const L = I18N[state.lang].uv;
    if (uv < 3) return L[0];
    if (uv < 6) return L[1];
    if (uv < 8) return L[2];
    if (uv < 11) return L[3];
    return L[4];
}

function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/* ------------------------------------------------------------
   State
   ------------------------------------------------------------ */
const state = {
    lang: "de",          // aktuelle Sprache: "de" | "en"
    raw: { cr: null, crh: null, crd: null, cre: null },
    data: null,          // { current, hour, daily, extra }
    lastModified: null,
    charts: {},
    rad: null,           // { pts: [{tm, label, v}] } – 24-h-Dosisrate (µSv/h)
    radChart: null,      // Chart.js-Instanz der 24-h-Strahlungskarte
    rad31: null,         // { rows: { "JJJJ-MM-TT": [max, min] } } – 31-Tage-Übersicht
    ovMode: "temp",      // Tagesübersichts-Modus: "temp" | "rad"
    ok: false
};

/* ------------------------------------------------------------
   Hero-Icons (Inline-SVG)
   ------------------------------------------------------------ */
const ICONS = {
    sun: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="12" fill="#ffd166"/><g stroke="#ffd166" stroke-width="3.4" stroke-linecap="round"><line x1="32" y1="8" x2="32" y2="14"/><line x1="32" y1="50" x2="32" y2="56"/><line x1="8" y1="32" x2="14" y2="32"/><line x1="50" y1="32" x2="56" y2="32"/><line x1="15" y1="15" x2="19.5" y2="19.5"/><line x1="44.5" y1="44.5" x2="49" y2="49"/><line x1="49" y1="15" x2="44.5" y2="19.5"/><line x1="19.5" y1="44.5" x2="15" y2="49"/></g></svg>`,
    moon: `<svg viewBox="0 0 64 64"><path fill="#cbd5e1" d="M47 12a24 24 0 1 0 5 46 26 26 0 0 1-5-46z"/><circle cx="24" cy="28" r="3" fill="#94a3b8" opacity="0.6"/><circle cx="33" cy="42" r="2" fill="#94a3b8" opacity="0.6"/></svg>`,
    cloud: `<svg viewBox="0 0 64 64"><path fill="#8fa3bd" d="M20 46a11 11 0 0 1 1.5-21.9A15 15 0 0 1 50.5 30 10 10 0 0 1 49 46H20z" opacity="0.9"/></svg>`,
    cloudSun: `<svg viewBox="0 0 64 64"><circle cx="41" cy="22" r="9.5" fill="#ffd166"/><g stroke="#ffd166" stroke-width="3" stroke-linecap="round"><line x1="41" y1="4" x2="41" y2="9"/><line x1="55" y1="10" x2="58.5" y2="6.5"/><line x1="59" y1="22" x2="64" y2="22" opacity="0"/><line x1="58" y1="34" x2="61.5" y2="37.5"/><line x1="57" y1="10" x2="61" y2="6.5"/><line x1="27" y1="10" x2="23.5" y2="6.5"/></g><path fill="#aebfd4" d="M17 48a10 10 0 0 1 1.4-19.9A13.6 13.6 0 0 1 44.8 34 9 9 0 0 1 43 48H17z"/></svg>`,
    cloudRain: `<svg viewBox="0 0 64 64"><path fill="#8fa3bd" d="M20 42a11 11 0 0 1 1.5-21.9A15 15 0 0 1 50.5 26 10 10 0 0 1 49 42H20z" opacity="0.9"/><g stroke="#5aa9ff" stroke-width="3.4" stroke-linecap="round"><line x1="24" y1="48" x2="22" y2="56"/><line x1="33" y1="48" x2="31" y2="56"/><line x1="42" y1="48" x2="40" y2="56"/></g></svg>`,
    fog: `<svg viewBox="0 0 64 64"><path fill="#8fa3bd" d="M20 38a11 11 0 0 1 1.5-21.9A15 15 0 0 1 50.5 22 10 10 0 0 1 49 38H20z" opacity="0.75"/><g stroke="#93a1b8" stroke-width="3.4" stroke-linecap="round"><line x1="16" y1="45" x2="48" y2="45"/><line x1="20" y1="52" x2="44" y2="52"/><line x1="24" y1="59" x2="40" y2="59"/></g></svg>`
};
function heroIconFor(d, sunAlt) {
    const raining = (d.current.rainRate != null && d.current.rainRate > 0.05);
    const night = sunAlt == null || sunAlt < 0;
    if (raining) return ICONS.cloudRain;
    if (night) return ICONS.moon;
    if (d.current.humidity != null && d.current.humidity >= 98) return ICONS.fog;
    const s = d.current.solar;
    if (s == null || s < 40) return ICONS.cloud;
    if (s < 220) return ICONS.cloudSun;
    return ICONS.sun;
}

/* ------------------------------------------------------------
   Mond-Icon (SVG, Phase)
   ------------------------------------------------------------ */
function moonSvg(phase, fraction) {
    // phase 0 = Neumond, 0.5 = Vollmond
    const r = 20, c = 20;
    const waxing = phase < 0.5;
    let d;
    if (fraction < 0.01) {
        d = ""; // Neumond: nur dunkler Kreis
    } else if (fraction > 0.99) {
        d = `M ${c} 0 A ${r} ${r} 0 1 1 ${c} ${2 * r} A ${r} ${r} 0 1 1 ${c} 0 Z`;
    } else {
        // Terminator: halbelliptisch, rx = r·|2f−1|
        const waxing = phase < 0.5;        // 0→0.5 zunehmend (Licht rechts)
        const gibbous = fraction > 0.5;
        const litRight = waxing;
        // Sichel (f<0.5): Terminatorkerbe zur beleuchteten Kante,
        // gibbös (f>0.5): zur dunklen Seite hin
        const termRight = (waxing && !gibbous) || (!waxing && gibbous);
        const rx = Math.max(r * Math.abs(2 * fraction - 1), 0.01);
        // Außenbogen 12→6 Uhr über beleuchtete Seite: rechts = Sweep 1
        const outerSweep = litRight ? 1 : 0;
        // Terminator 6→12 Uhr: rechte Seite = Sweep 0, linke = Sweep 1
        const innerSweep = termRight ? 0 : 1;
        d = `M ${c} 0 A ${r} ${r} 0 0 ${outerSweep} ${c} ${2 * r}`
          + ` A ${rx} ${r} 0 0 ${innerSweep} ${c} 0 Z`;
    }
    return `<svg viewBox="0 0 40 40">
        <circle cx="${c}" cy="${c}" r="${r}" fill="rgba(148,163,184,0.22)"/>
        ${d ? `<path d="${d}" fill="#e2e8f0"/>` : ""}
    </svg>`;
}

function moonPhaseName(phase, fraction) {
    // phase: 0 = Neumond, 0.25 = erstes Viertel, 0.5 = Vollmond,
    //        0.75 = letztes Viertel, 1 = Neumond
    const names = I18N[state.lang].moon;
    if (fraction < 0.04) return names[0];
    if (phase < 0.23) return names[1];
    if (phase < 0.27) return names[2];
    if (phase < 0.48) return names[3];
    if (phase < 0.52) return names[4];
    if (phase < 0.73) return names[5];
    if (phase < 0.77) return names[6];
    return names[7];
}

/* ------------------------------------------------------------
   Zeitleisten (relativ zu jetzt)
   ------------------------------------------------------------ */
/** X-Achsen-Labels für die 24h-Charts.
    Nutzt die echten WDL-Zeitstempel (UTC "HH:MM"), sofern vorhanden;
    Fallback: stündlich zurückgerechnet von jetzt. */
function hourLabels24(stamps, now) {
    if (Array.isArray(stamps) && stamps.length === 24) {
        const ok = stamps.every(s => s && /^\d{1,2}:\d{2}$/.test(s));
        if (ok) {
            return stamps.map(s => {
                const [h, m] = s.split(":").map(x => parseInt(x, 10) || 0);
                // Datum beliebig (1.1.1970): wir brauchen nur die lokale Uhrzeit
                return FMT.hm.format(new Date(Date.UTC(1970, 0, 1, h, m)));
            });
        }
    }
    const out = [];
    for (let i = 23; i >= 0; i--) out.push(FMT.hm.format(new Date(now.getTime() - i * 3600e3)));
    return out;
}
function dayLabels32(now) {
    // 31 Tage (ältester … gestern) + heute
    const out = [];
    for (let i = 31; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 86400e3);
        out.push(FMT.dmy.format(d));
    }
    return out;
}

/* ------------------------------------------------------------
   Rendering
   ------------------------------------------------------------ */
const $ = id => document.getElementById(id);

function renderAll(d, now) {
    renderHero(d, now);
    renderKpis(d);
    renderCharts(d, now);
    renderSunMoon(d, now);
    renderRecords();
}

function renderHero(d, now) {
    const c = d.current;
    const sunAlt = SunCalc.getPosition(now, STATION.lat, STATION.lon).altitude;
    $("temp-now").textContent = fmtNum(c.temp, 1);
    $("condition-text").textContent = conditionName(c.condition);
    $("hilo-text").textContent =
        `↑ ${fmtTemp(c.tempDayHigh)}  /  ↓ ${fmtTemp(c.tempDayLow)}  ·  ${t("feelsL")} ${fmtTemp(c.feels)}  ·  ${t("dewPtL")} ${fmtTemp(c.dew)}`;
    $("hero-icon").innerHTML = heroIconFor(d, sunAlt);

    drawSparkline(d.hour.temp, now);
}

// Zustand der Sparkline für die Hover-Interaktion
let sparkData = null;   // { values, now, w }
let sparkHoverI = -1;   // gehoverter Punkindex (−1 = keiner)

function drawSparkline(values, now) {
    const canvas = $("spark-canvas");
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 600;
    const h = 112;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const v = values.filter(x => x != null);
    if (!v.length) return;
    let min = Math.min(...v), max = Math.max(...v);
    if (max - min < 1) { const mid = (max + min) / 2; min = mid - 0.5; max = mid + 0.5; }
    const pad = (max - min) * 0.15;
    min -= pad; max += pad;
    const X = i => 2 + (i / (values.length - 1)) * (w - 4);
    const Y = val => h - 4 - ((val - min) / (max - min)) * (h - 8);

    const color = cssVar("--c-temp");
    // Fläche
    ctx.beginPath();
    values.forEach((val, i) => {
        if (val == null) return;
        if (i === 0) ctx.moveTo(X(i), Y(val)); else ctx.lineTo(X(i), Y(val));
    });
    const lastX = X(values.length - 1);
    ctx.lineTo(lastX, h); ctx.lineTo(2, h); ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, color + "55");
    grad.addColorStop(1, color + "00");
    ctx.fillStyle = grad;
    ctx.fill();
    // Linie
    ctx.beginPath();
    values.forEach((val, i) => {
        if (val == null) return;
        if (i === 0) ctx.moveTo(X(i), Y(val)); else ctx.lineTo(X(i), Y(val));
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = "round";
    ctx.stroke();
    // Endpunkt
    const last = values[values.length - 1];
    if (last != null) {
        ctx.beginPath();
        ctx.arc(X(values.length - 1), Y(last), 3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
    }
    // Hover-Punkt (wie Chart.js pointHover) – wird bei pointermove gesetzt
    sparkData = { values, now, w };
    if (sparkHoverI >= 0 && sparkHoverI < values.length) {
        const i = sparkHoverI;
        const j = sparkNearestValueIndex(i, values);
        if (j >= 0) {
            ctx.beginPath();
            ctx.arc(X(j), Y(values[j]), 4.5, 0, Math.PI * 2);
            ctx.fillStyle = cssVar("--bg");
            ctx.fill();
            ctx.beginPath();
            ctx.arc(X(j), Y(values[j]), 2.8, 0, Math.PI * 2);
            ctx.fillStyle = color;
            ctx.fill();
        }
    }
    // min/max Beschriftung
    $("spark-range").textContent =
        `${fmtTemp(Math.min(...values.filter(x => x != null)))} … ${fmtTemp(Math.max(...values.filter(x => x != null)))}`;
}

/** Index des nächstliegenden nicht-leeren Wertes um i (−1 wenn keiner). */
function sparkNearestValueIndex(i, values) {
    if (values[i] != null) return i;
    for (let r = 1; r < values.length; r++) {
        if (i - r >= 0 && values[i - r] != null) return i - r;
        if (i + r < values.length && values[i + r] != null) return i + r;
    }
    return -1;
}

/** Tooltip über der Sparkline, gleich formatiert wie die Chart.js-Tooltips:
    Titel = Uhrzeit, Wert = Temperatur (fmtNum + Einheit).
    Punkt 59 = „jetzt“, die übrigen liegen 1 min weiter zurück. */
function updateSparkTip(i) {
    const tip = $("spark-tip");
    const canvas = $("spark-canvas");
    if (!sparkData) return;
    const { values, now } = sparkData;
    const n = values.length;
    const t = new Date(now.getTime() - (n - 1 - i) * 60000);
    const j = sparkNearestValueIndex(i, values);
    tip.innerHTML =
        `<span class="tip-title">${FMT.hm.format(t)}</span>` +
        `<span class="tip-body">${j >= 0 ? `${fmtNum(values[j], 1)} °C` : "–"}</span>`;
    const wpx = canvas.clientWidth || 600;
    let left = 2 + (i / (n - 1)) * (wpx - 4);
    tip.hidden = false;
    const tw = tip.offsetWidth;
    left = Math.max(tw / 2 + 2, Math.min(wpx - tw / 2 - 2, left));
    tip.style.left = left + "px";
}

function renderKpis(d) {
    const c = d.current;

    // Wind
    $("wind-now").textContent = fmtNum(c.windNow, 1);
    $("wind-avg").textContent = fmtNum(c.windAvg, 1) + " km/h";
    $("wind-gust").textContent = fmtNum(c.gustNow, 1) + " km/h";
    $("wind-daymax").textContent = `${fmtNum(c.windDayMax, 1)} / ${fmtNum(c.gustDayMax, 1)}`;
    // Beaufort-Skala ist für die 10-Minuten-Mittelung definiert
    const b = beaufort(c.windAvg10 != null ? c.windAvg10 : c.windAvg);
    $("wind-beaufort").textContent = b.b == null ? "–" : `Bft ${b.b} · ${b.name}`;
    $("wind-dir").textContent = `${dirDeg2Compass(c.windDir)} · ${fmtNum(c.windDir, 0)}°`;
    $("wind-dir-sub").textContent =
        c.windDirAvg != null ? `${t("avgDir")}${dirDeg2Compass(c.windDirAvg)} ${fmtNum(c.windDirAvg, 0)}°` : t("windDirSub");
    // Pfeil zeigt in die Richtung, AUS DER der Wind kommt (Pfeilspitze = Quelle)
    const arrow = $("compass-arrow");
    arrow.style.transformOrigin = "50px 50px";
    arrow.style.transform = `rotate(${c.windDir != null ? c.windDir : 0}deg)`;

    // Luftdruck
    $("baro-now").textContent = fmtNum(c.baro, 1);
    const delta60 = (c.baro != null && d.hour.baro[59] != null) ? c.baro - d.hour.baro[59] : null;
    const trendEl = $("baro-trend");
    if (delta60 == null) {
        trendEl.textContent = "–";
    } else if (Math.abs(delta60) < 0.5) {
        trendEl.innerHTML = `<span class="flat">→ ${t("trendConstL")}</span>`;
    } else {
        const cls = delta60 > 0 ? "up" : "down";
        trendEl.innerHTML = `<span class="${cls}">${delta60 > 0 ? `↑ ${t("trendUpL")}` : `↓ ${t("trendDownL")}`}</span>`;
    }
    $("baro-delta").textContent = delta60 == null ? "–" :
        (delta60 > 0 ? "+" : "") + fmtNum(delta60, 1) + " hPa";
    $("baro-daylow").textContent = fmtNum(c.baroDayLow, 1) + " hPa";
    $("baro-dayhigh").textContent = fmtNum(c.baroDayHigh, 1) + " hPa";
    $("baro-note").textContent = c.baro == null ? "–" :
        (c.baro >= 1013.25 ? `+${fmtNum(c.baro - 1013.25, 1)} ${t("aboveNormalL")}` :
        `${fmtNum(c.baro - 1013.25, 1)} ${t("belowNormalL")}`);

    // Feuchte
    $("hum-now").textContent = fmtNum(c.humidity, 0);
    $("hum-dew").textContent = fmtTemp(c.dew);
    $("hum-feels").textContent = fmtTemp(c.feels);
    $("hum-daylow").textContent = fmtNum(c.humidityDayLow, 0) + " %";
    $("hum-dayhigh").textContent = fmtNum(c.humidityDayHigh, 0) + " %";
    $("hum-note").textContent = c.humidity == null ? "–" :
        c.humidity >= 98 ? t("fogLikelyL") :
        c.humidity >= 85 ? t("highHumL") :
        c.humidity <= 35 ? t("dryAirL") : t("normalHumL");

    // Regen
    $("rain-day").textContent = fmtNum(c.rainDay, 1);
    $("rain-month").textContent = fmtNum(c.rainMonth, 1) + " mm";
    $("rain-year").textContent = fmtNum(c.rainYear, 1) + " mm";
    $("rain-rate").textContent = fmtNum(c.rainRate, 1) + " mm/h";
    $("rain-ratemax").textContent = fmtNum(c.rainRateMax, 1) + " mm/h";
    $("rain-note").textContent = c.rainDay == null ? "–" :
        c.rainDay > 0 ? `${t("rainTodayL")}${fmtNum(c.rainDay, 1)} mm` : t("noRainTodayL");

    // UV
    $("uv-now").textContent = fmtNum(c.uv, 1);
    $("uv-cat").textContent = uvCategory(c.uv);
    $("uv-solar").textContent = c.solar == null ? "–" : `${fmtNum(c.solar, 0)} W/m²`;
    $("uv-sunhrs").textContent = d.extra.sunHoursToday == null ? "–" :
        `${fmtNum(d.extra.sunHoursToday, 0)} h`;
    const uvRec = (d.extra.records && d.extra.records.month || [])
        .find(r => r.label === "recUvMax");
    $("uv-maxmth").textContent = uvRec && uvRec.value != null ? fmtNum(uvRec.value, 1) : "–";
    const uv = c.uv;
    $("uv-note").textContent = uv == null ? "–" :
        uv < 3 ? t("uvNoteLow") :
        uv < 6 ? t("uvNoteModerate") :
        uv < 8 ? t("uvNoteHigh") :
        uv < 11 ? t("uvNoteVHigh") : t("uvNoteExtreme");
}

/* ------------------------------------------------------------
   Charts (Chart.js)
   ------------------------------------------------------------ */
function chartColors() {
    return {
        grid: cssVar("--grid-line"),
        text: cssVar("--text-muted"),
        tooltipBg: document.documentElement.dataset.theme === "light" ? "rgba(255,255,255,0.95)" : "rgba(10,16,28,0.94)",
        tooltipText: document.documentElement.dataset.theme === "light" ? "#182234" : "#e8edf5"
    };
}
function baseScales(extra) {
    const c = chartColors();
    const s = {
        x: {
            grid: { color: c.grid, drawTicks: false },
            ticks: { color: c.text, maxTicksLimit: 12, maxRotation: 0, font: { size: 10.5 } },
            border: { display: false }
        },
        y: Object.assign({
            grid: { color: c.grid, drawTicks: false },
            ticks: { color: c.text, font: { size: 10.5 } },
            border: { display: false }
        }, extra.y || {})
    };
    if (extra.y2) s.y2 = extra.y2;
    return s;
}
function tooltipOpts(unit) {
    const c = chartColors();
    return {
        backgroundColor: c.tooltipBg,
        titleColor: c.tooltipText,
        bodyColor: c.tooltipText,
        padding: 10,
        cornerRadius: 8,
        displayColors: false,
        callbacks: {
            label: ctx => ` ${fmtNum(ctx.parsed.y, 1)} ${unit}`
        }
    };
}

function destroyCharts() {
    for (const k of Object.keys(state.charts)) {
        state.charts[k].destroy();
        delete state.charts[k];
    }
}

function renderCharts(d, now) {
    destroyCharts();
    Chart.defaults.font.family = cssVar("--font") || "system-ui";
    Chart.defaults.font.size = 11;

    const labels24 = hourLabels24(d.extra.stamps24, now);

    /* 24 h Temperatur */
    state.charts.temp24 = new Chart($("chart-temp24"), {
        type: "line",
        data: {
            labels: labels24,
            datasets: [{
                label: t("dsTempL"),
                data: d.extra.temp24,
                borderColor: cssVar("--c-temp"),
                backgroundColor: ctx => {
                    const { chart } = ctx;
                    const { ctx: c2, chartArea } = chart;
                    if (!chartArea) return "transparent";
                    const g = c2.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                    g.addColorStop(0, cssVar("--c-temp") + "44");
                    g.addColorStop(1, cssVar("--c-temp") + "00");
                    return g;
                },
                fill: true,
                tension: 0.35,
                borderWidth: 2,
                pointRadius: 0,
                pointHoverRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: tooltipOpts("°C")
            },
            scales: baseScales({ y: { suggestedMin: Math.min(...d.extra.temp24.filter(v => v != null)) - 1 } })
        }
    });
    setLegend("legend-temp", [
        ["--c-temp", `${t("legendCurrentL")} ${fmtTemp(d.current.temp)}`]
    ]);

    /* 24 h Luftdruck */
    state.charts.baro24 = new Chart($("chart-baro24"), {
        type: "line",
        data: {
            labels: labels24,
            datasets: [{
                label: t("dsBaroL"),
                data: d.extra.baro24,
                borderColor: cssVar("--c-baro"),
                backgroundColor: cssVar("--c-baro"),
                tension: 0.35,
                borderWidth: 2,
                pointRadius: 0,
                pointHoverRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: Object.assign(tooltipOpts("hPa"), {
                    callbacks: { label: ctx => ` ${t("tipBaroL")}: ${fmtNum(ctx.parsed.y, 1)} hPa` }
                })
            },
            scales: baseScales({
                y: {
                    suggestedMin: Math.min(...d.extra.baro24.filter(v => v != null)) - 3
                }
            })
        }
    });
    setLegend("legend-baro", [
        ["--c-baro", `${fmtNum(d.current.baro, 1)} hPa`]
    ]);

    /* 24 h Sonnenstrahlung */
    state.charts.solar24 = new Chart($("chart-solar24"), {
        type: "line",
        data: {
            labels: labels24,
            datasets: [{
                label: t("dsSolarL"),
                data: d.extra.solar24,
                borderColor: cssVar("--c-solar"),
                backgroundColor: ctx => {
                    const { chart } = ctx;
                    const { ctx: c2, chartArea } = chart;
                    if (!chartArea) return "transparent";
                    const g = c2.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                    g.addColorStop(0, cssVar("--c-solar") + "44");
                    g.addColorStop(1, cssVar("--c-solar") + "00");
                    return g;
                },
                fill: true,
                tension: 0.35,
                borderWidth: 1.8,
                pointRadius: 0,
                pointHoverRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: Object.assign(tooltipOpts("W/m²"), {
                    callbacks: { label: ctx => ` ${t("tipSolarL")}: ${fmtNum(ctx.parsed.y, 0)} W/m²` }
                })
            },
            scales: baseScales({ y: { beginAtZero: true } })
        }
    });
    setLegend("legend-solar", [
        ["--c-solar", `${fmtNum(d.current.solar, 0)} W/m²`]
    ]);

    /* Tageübersicht: abhängig vom Modus (temp/rad) */
    renderOverview(state.data, now);
}

function renderOverview(d, now) {
    if (state.ovMode === "rad") {
        renderRad31Chart(now);
        return;
    }
    renderDaysChart(d, now);
}

function renderDaysChart(d, now) {
    const labels32 = dayLabels32(now);
    const tempHigh = d.daily.tempHigh.concat([d.current.tempDayHigh]);
    const tempLow = d.daily.tempLow.concat([d.current.tempDayLow]);
    const rain = d.daily.rain.concat([d.current.rainDay]);

    state.charts.days = new Chart($("chart-days"), {
        data: {
            labels: labels32,
            datasets: [
                {
                    type: "bar",
                    label: t("dsRainL"),
                    data: rain,
                    backgroundColor: cssVar("--c-rain") + "88",
                    hoverBackgroundColor: cssVar("--c-rain"),
                    borderRadius: 3,
                    yAxisID: "y2",
                    order: 3
                },
                {
                    type: "line",
                    label: t("dsDayMaxL"),
                    data: tempHigh,
                    borderColor: cssVar("--c-temp"),
                    backgroundColor: cssVar("--c-temp"),
                    tension: 0.3,
                    borderWidth: 2,
                    pointRadius: 1.6,
                    pointHoverRadius: 4,
                    yAxisID: "y",
                    order: 1
                },
                {
                    type: "line",
                    label: t("dsDayMinL"),
                    data: tempLow,
                    borderColor: cssVar("--c-wind"),
                    backgroundColor: cssVar("--c-wind"),
                    tension: 0.3,
                    borderWidth: 2,
                    pointRadius: 1.6,
                    pointHoverRadius: 4,
                    yAxisID: "y",
                    order: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    ...tooltipOpts(""),
                    callbacks: {
                        title: items => {
                            const i = items[0].dataIndex;
                            return i === 31 ? items[0].label + " " + t("todayParenL") : items[0].label;
                        },
                        label: ctx => {
                            const v = ctx.parsed.y;
                            if (ctx.dataset.type === "bar") return ` ${t("tipRainL")}: ${fmtNum(v, 1)} mm`;
                            return ` ${ctx.dataset.label}: ${fmtNum(v, 1)} °C`;
                        }
                    }
                }
            },
            scales: baseScales({
                y: {
                    suggestedMin: Math.min(...tempLow.filter(v => v != null)) - 2
                },
                y2: {
                    position: "right",
                    grid: { drawOnChartArea: false },
                    ticks: { color: cssVar("--c-rain"), font: { size: 10.5 } },
                    border: { display: false },
                    beginAtZero: true
                }
            })
        }
    });
    setLegend("legend-days", [
        ["--c-temp", t("dsDayMaxL")],
        ["--c-wind", t("dsDayMinL")],
        ["--c-rain", `${t("dsRainL")} (mm)`]
    ]);
}

function setLegend(id, items) {
    const el = $(id);
    el.innerHTML = items.map(([varName, label]) =>
        `<span class="lg"><span class="lg-dot" style="background:var(${varName})"></span>${label}</span>`
    ).join("");
}

/* ------------------------------------------------------------
   Strahlung (Radiation) – Dosisrate in µSv/h, eigenes Laden
   (radmon.txt, extern alle 10 min gefüllt). Karte bleibt
   versteckt, solange keine Daten lesbar sind.
   ------------------------------------------------------------ */
const RAD_ROW = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2}),(\d+(?:\.\d+)?)$/;

function parseRad(text, now) {
    const cutoff = now.getTime() - 24 * 3600e3;
    const pts = [];
    for (const raw of String(text).split(/\r?\n/)) {
        const m = RAD_ROW.exec(raw.trim());
        if (!m) continue;
        const tm = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
        if (tm < cutoff || tm > now.getTime() + 60e3) continue;
        const v = parseFloat(m[7]);
        if (!(v >= 0 && v <= 100)) continue;
        pts.push({ tm, label: FMT.hm.format(new Date(tm)), v });
    }
    return pts.sort((a, b) => a.tm - b.tm);
}

async function loadRad() {
    const url = STATION.files && STATION.files.rad;
    const card = $("rad-card");
    const kpi = $("kpi-rad");
    const clear = () => { card.hidden = true; kpi.hidden = true; state.rad = null; };
    if (!url) { clear(); return; }
    let r;
    try { r = await fetchText(url); } catch (e) { clear(); return; }
    const pts = parseRad(r.text, new Date());
    if (!pts.length) { clear(); return; }
    card.hidden = false;
    kpi.hidden = false;
    state.rad = { pts, lastModified: r.lastModified };
    // KPI-Dashlet: aktueller Wert + 24-h-Spanne
    const vals = pts.map(p => p.v);
    $("rad-now").textContent = fmtNum(vals[vals.length - 1], 3);
    $("rad-min24").textContent = fmtNum(Math.min(...vals), 3);
    $("rad-max24").textContent = fmtNum(Math.max(...vals), 3);
    $("rad-avg24").textContent = fmtNum(vals.reduce((a, b) => a + b, 0) / vals.length, 3);
    $("rad-upd").textContent = FMT.hm.format(new Date(pts[pts.length - 1].tm));
    renderRadChart();
}

function renderRadChart() {
    if (!state.rad) return;
    if (state.radChart) { state.radChart.destroy(); state.radChart = null; }
    const pts = state.rad.pts;
    const vals = pts.map(p => p.v);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = Math.max((hi - lo) * 0.25, 0.003);
    const col = cssVar("--c-rad");
    state.radChart = new Chart($("chart-rad24"), {
        type: "line",
        data: {
            labels: pts.map(p => p.label),
            datasets: [{
                label: t("dsRadL"),
                data: vals,
                // wie die übrigen 24-h-Charts: einheitliche Linienfarbe +
                // vertikales Fill (oben leicht gefärbt → unten transparent)
                borderColor: col,
                backgroundColor: ctx => {
                    const { chart } = ctx;
                    const { ctx: c2, chartArea } = chart;
                    if (!chartArea) return "transparent";
                    const g = c2.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
                    g.addColorStop(0, col + "44");
                    g.addColorStop(1, col + "00");
                    return g;
                },
                fill: true,
                tension: 0.35,
                borderWidth: 2,
                pointRadius: 0,
                pointHoverRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: Object.assign(tooltipOpts("µSv/h"), {
                    callbacks: { label: ctx => ` ${fmtNum(ctx.parsed.y, 3)} µSv/h` }
                })
            },
            scales: baseScales({ y: { suggestedMin: lo - pad, suggestedMax: hi + pad } })
        }
    });
    // Legende wie bei Sonnenstrahlung: Punkt + aktueller Wert (ohne „aktuell")
    setLegend("legend-rad", [
        ["--c-rad", `${fmtNum(vals[vals.length - 1], 3)} µSv/h`]
    ]);
}

/* ------------------------------------------------------------
   Tagesübersicht, Modus „Strahlung": 31 Tage Dosisrate
   (radmon31.txt: eine Zeile pro Tag „JJJJ-MM-TT,max,min")
   ------------------------------------------------------------ */
const RAD31_ROW = /^(\d{4}-\d{2}-\d{2}),(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/;

async function loadRad31() {
    const url = STATION.files && STATION.files.rad31;
    if (!url) { state.rad31 = null; syncRad31View(); return; }
    let rows;
    try {
        const r = await fetchText(url);
        rows = {};
        for (const raw of r.text.split(/\r?\n/)) {
            const m = RAD31_ROW.exec(raw.trim());
            if (!m) continue;
            const mx = parseFloat(m[2]), mn = parseFloat(m[3]);
            if (!(mx >= 0 && mx <= 100 && mn >= 0 && mn <= mx)) continue;
            rows[m[1]] = [mx, mn];
        }
        if (!Object.keys(rows).length) rows = null;
    } catch (e) { rows = null; }
    state.rad31 = rows ? { rows } : null;
    syncRad31View();
    if (state.data) renderRecords();
}

// Datumsschlüssel (lokal) passend zu dayLabels32(): 32 Einträge, heute last
function dayKeys32(now) {
    const out = [];
    for (let i = 31; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 86400e3);
        out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` +
                 `-${String(d.getDate()).padStart(2, "0")}`);
    }
    return out;
}

function renderRad31Chart(now) {
    if (state.charts.daysRad) {
        state.charts.daysRad.destroy();
        delete state.charts.daysRad;
    }
    const cv = $("chart-days-rad");
    const empty = $("days-rad-empty");
    const hasData = state.rad31 && state.rad31.rows;
    empty.hidden = !!hasData;
    cv.hidden = !hasData;
    if (!hasData) { $("legend-days").innerHTML = ""; return; }

    const keys = dayKeys32(now);
    const labels = dayLabels32(now);
    const max = [], min = [];
    for (const k of keys) {
        const row = state.rad31.rows[k];
        max.push(row ? row[0] : null);
        min.push(row ? row[1] : null);
    }
    const lo = Math.min(...min.filter(v => v != null));
    state.charts.daysRad = new Chart(cv, {
        data: {
            labels,
            datasets: [
                {
                    type: "line",
                    label: t("dsDayMaxL"),
                    data: max,
                    borderColor: cssVar("--c-rad"),
                    backgroundColor: cssVar("--c-rad"),
                    tension: 0.3,
                    borderWidth: 2,
                    pointRadius: 1.6,
                    pointHoverRadius: 4,
                    spanGaps: true,
                    yAxisID: "y",
                    order: 1
                },
                {
                    type: "line",
                    label: t("dsDayMinL"),
                    data: min,
                    // wie im Temperatur-Modus: Max und Min in
                    // unterschiedlichen Farben (hier Lime + Blau)
                    borderColor: cssVar("--c-wind"),
                    backgroundColor: cssVar("--c-wind"),
                    tension: 0.3,
                    borderWidth: 2,
                    pointRadius: 1.6,
                    pointHoverRadius: 4,
                    spanGaps: true,
                    yAxisID: "y",
                    order: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    ...tooltipOpts("µSv/h"),
                    callbacks: {
                        title: items => {
                            const i = items[0].dataIndex;
                            return i === 31 ? items[0].label + " " + t("todayParenL") : items[0].label;
                        },
                        label: ctx => ` ${ctx.dataset.label}: ${fmtNum(ctx.parsed.y, 3)} µSv/h`
                    }
                }
            },
            scales: baseScales({
                y: { suggestedMin: lo - 0.005 }
            })
        }
    });
    setLegend("legend-days", [
        ["--c-rad", t("dsDayMaxL")],
        ["--c-wind", t("dsDayMinL")]
    ]);
}

function applyOverviewMode() {
    const isRad = state.ovMode === "rad";
    document.querySelectorAll(".seg-btn[data-ov]").forEach(b =>
        b.classList.toggle("active", b.dataset.ov === state.ovMode));
    const sub = $("chart-days-sub");
    sub.dataset.i18n = isRad ? "chartDaysSubRad" : "chartDaysSub";
    sub.textContent = t(isRad ? "chartDaysSubRad" : "chartDaysSub");
    $("chart-days").hidden = isRad;
    if (state.charts.days) { state.charts.days.destroy(); delete state.charts.days; }
    if (isRad) {
        renderRad31Chart(new Date());
    } else {
        $("chart-days-rad").hidden = true;
        $("days-rad-empty").hidden = true;
        if (state.charts.daysRad) { state.charts.daysRad.destroy(); delete state.charts.daysRad; }
        if (state.data) renderDaysChart(state.data, new Date());
    }
}

/* Strahlungsansicht in der Tagesübersicht aktuell halten
   (nach Datenwechsel bzw. beim Umschalten). */
function syncRad31View() {
    if (state.ovMode !== "rad") return;
    applyOverviewMode();
}

/* ------------------------------------------------------------
   Sonne & Mond
   ------------------------------------------------------------ */
function renderSunMoon(d, now) {
    const times = SunCalc.getTimes(now, STATION.lat, STATION.lon);
    const pos = SunCalc.getPosition(now, STATION.lat, STATION.lon);

    $("sunrise").textContent = FMT.hm.format(times.sunrise);
    $("sunset").textContent = FMT.hm.format(times.sunset);
    $("daylength").textContent = fmtDur(times.sunset - times.sunrise);
    $("nightlength").textContent = fmtDur(Math.max(0, 86400e3 - (times.sunset - times.sunrise)));

    // 3D-Hemisphäre: Sonnenstandsbild aus echten Azimut/Höhe (SunCalc)
    renderSunDome(times, pos, now);
    $("sun-alt").textContent = pos.altitude >= 0 ?
        `${Math.round(pos.altitude * 180 / Math.PI)}°` : "–";

    // Mond
    const illum = SunCalc.getMoonIllumination(now);
    $("moon-phase-icon").innerHTML = moonSvg(illum.phase, illum.fraction);
    $("moon-phase-name").textContent = moonPhaseName(illum.phase, illum.fraction);
    $("moon-phase-sub").textContent = `${t("illuminationL")}: ${Math.round(illum.fraction * 100)} %`;

    // Mondauf-/untergang (exakt via getMoonTimes)
    const times2 = moonTimesToday(now);
    $("moonrise").textContent = times2.rise ? FMT.hm.format(times2.rise) : "–";
    $("moonset").textContent = times2.set ? FMT.hm.format(times2.set) : "–";
    // Mondhöhe (wie Sonnenhöhe: nur über dem Horizont)
    const mpos = SunCalc.getMoonPosition(now, STATION.lat, STATION.lon);
    $("moon-alt").textContent = mpos.altitude >= 0 ?
        `${Math.round(mpos.altitude * 180 / Math.PI)}°` : "–";
}

/** SVG-Element mit Attributen erzeugen. */
function svgEl(tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
}

/** SunCalc-Azimut (0 = Süd, positiv nach Westen) → Kompassazimut in Grad
    (0 = N, 90 = O, 180 = S, 270 = W). */
function sunAzDeg(pos) {
    return (pos.azimuth * 180 / Math.PI + 180) % 360;
}

/** Kompassazimut + Höhe (rad) → Bildpunkt der 3D-Hemisphäre.
    Stereografische Projektion (Standpunkt: Zenit), schräg von oben
    betrachtet: die Vertikale wird um k gestaucht, die Kuppel erscheint
    als Halbkugel. Höhe 0° → Rand, 90° → Mittelpunkt. */
function domePt(azDeg, altRad, R, cx, cy, k) {
    const r = R * Math.cos(altRad) / (1 + Math.sin(altRad));
    const a = azDeg * Math.PI / 180;
    return [cx + r * Math.sin(a), cy - r * Math.cos(a) * k];
}

/** Zeichnet die 3D-Hemisphäre (Sonne-Hemisphäre, klassisches
    Sonnenstandsbild): Horizont-Ellipse, Höhenkreise 30°/60°,
    Himmelsrichtungen N/O/S/W + Spokes alle 45°, kompletter Tagesverlauf
    (verstrichener Teil solid mit Verlauf, Rest gestrichelt),
    aktuelle Sonnenposition als Punkt. */
function renderSunDome(times, pos, now) {
    const svg = $("sun-arc");
    svg.innerHTML = "";
    const cx = 150, cy = 118, R = 112, k = 0.62;
    const nowMs = now.getTime();

    // Verlauf für den verstrichenen Pfad (Ost → West)
    const defs = svgEl("defs");
    const grad = svgEl("linearGradient", { id: "arcGrad", gradientUnits: "userSpaceOnUse",
        x1: cx - R, y1: cy, x2: cx + R, y2: cy });
    grad.append(
        svgEl("stop", { offset: "0%", "stop-color": "#ffd166", "stop-opacity": "0.55" }),
        svgEl("stop", { offset: "50%", "stop-color": "#ffd166" }),
        svgEl("stop", { offset: "100%", "stop-color": "#ff9f43", "stop-opacity": "0.55" }));
    defs.append(grad);
    svg.append(defs);

    // Gitter: Höhenkreise 30°/60°, Azimut-Linien alle 45°, Horizont
    const grid = svgEl("g", { class: "arc-grid" });
    for (const hDeg of [30, 60]) {
        const h = hDeg * Math.PI / 180;
        const r = R * Math.cos(h) / (1 + Math.sin(h));
        grid.append(svgEl("ellipse", { cx, cy, rx: r, ry: r * k }));
    }
    for (let a = 0; a < 360; a += 45) {
        const [x, y] = domePt(a, 0, R, cx, cy, k);
        grid.append(svgEl("line", { x1: cx, y1: cy, x2: x, y2: y,
            class: a % 90 === 0 ? "cardinal" : undefined }));
    }
    grid.append(svgEl("ellipse", { cx, cy, rx: R, ry: R * k, class: "arc-horizon" }));
    svg.append(grid);

    // Beschriftung: Himmelsrichtungen + Höhenkreise
    const lab = svgEl("g");
    const addText = (x, y, txt, cls, anchor) => {
        const e = svgEl("text", { x, y, class: cls, "text-anchor": anchor || "middle" });
        e.textContent = txt;
        lab.append(e);
    };
    addText(cx, cy - R * k - 10, t("arcN"), "arc-label");
    addText(cx, cy + R * k + 16, t("arcS"), "arc-label");
    addText(cx + R + 14, cy + 4, t("arcE"), "arc-label");
    addText(cx - R - 14, cy + 4, t("arcW"), "arc-label");
    for (const hDeg of [30, 60]) {
        const h = hDeg * Math.PI / 180;
        const r = R * Math.cos(h) / (1 + Math.sin(h));
        addText(cx - 4, cy - r * k - 3, `${hDeg}°`, "arc-alt-lab", "end");
    }
    svg.append(lab);

    // Sonnenverlauf: nur den aktuellen Lauf (Auf- → Untergang) zeigen.
    // Solid = zurückgelegt (Aufgang → jetzt), gestrichelt = was noch kommt
    // (jetzt → Untergang), Punkt an der Grenze (= Position). Nach dem
    // Untergang: nächster Lauf komplett gestrichelt (Prediction).
    const sun = svgEl("g", { class: "arc-sun" });
    const toPath = pts => "M " + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ");
    const sunSample = (t0, t1, n = 100) => {
        const pts = [];
        for (let i = 0; i <= n; i++) {
            const tm = t0 + (t1 - t0) * i / n;
            const p = SunCalc.getPosition(new Date(tm), STATION.lat, STATION.lon);
            if (p.altitude > -0.02)
                pts.push({ tm, xy: domePt(sunAzDeg(p), p.altitude, R, cx, cy, k) });
        }
        return pts;
    };
    const sunUp = !!times.sunrise && !!times.sunset &&
        now >= times.sunrise && now <= times.sunset;
    if (times.sunrise && times.sunset) {
        if (sunUp) {
            // Aktueller Lauf: zurückgelegt solid, Rest gestrichelt, Punkt
            const pts = sunSample(times.sunrise.getTime(), times.sunset.getTime());
            const before = pts.filter(p => p.tm <= nowMs).map(p => p.xy);
            let after = pts.filter(p => p.tm > nowMs).map(p => p.xy);
            if (before.length && after.length) after = [before[before.length - 1], ...after];
            if (before.length >= 2) sun.append(svgEl("path", { d: toPath(before), class: "arc-elapsed" }));
            if (after.length >= 2) sun.append(svgEl("path", { d: toPath(after), class: "arc-path" }));
            if (pos.altitude >= 0) {
                const [x, y] = domePt(sunAzDeg(pos), pos.altitude, R, cx, cy, k);
                sun.append(svgEl("circle", { cx: x, cy: y, r: 7, class: "arc-dot" }));
            }
        } else {
            // Sonne untergegangen: nächster Lauf (Prediction) → gestrichelt
            const nt = now < times.sunrise ? times :
                SunCalc.getTimes(new Date(nowMs + 86400e3), STATION.lat, STATION.lon);
            if (nt.sunrise && nt.sunset) {
                const pts = sunSample(nt.sunrise.getTime(), nt.sunset.getTime());
                if (pts.length >= 2)
                    sun.append(svgEl("path", { d: toPath(pts.map(p => p.xy)), class: "arc-predicted" }));
            }
        }
    }
    svg.append(sun);

    // Mondverlauf: gleiche Regeln wie die Sonne. Ist der Mond oben, zeigt
    // der aktuelle Lauf (Aufgang → jetzt solid, jetzt → Untergang
    // gestrichelt, Punkt an der Grenze); nach dem Monduntergang der
    // nächste Lauf komplett gestrichelt (Prediction).
    const moon = svgEl("g", { class: "arc-moon" });
    const moonXY = tm => {
        const mp = SunCalc.getMoonPosition(new Date(tm), STATION.lat, STATION.lon);
        return mp.altitude > -0.02 ?
            domePt(sunAzDeg(mp), mp.altitude, R, cx, cy, k) : null;
    };
    // Auf-/Untergang-Ereignisse (±3 UTC-Tage) sammeln und zu Läufen paaren
    const evs = [];
    for (let off = -3; off <= 3; off++) {
        const mt = SunCalc.getMoonTimes(new Date(nowMs + off * 86400e3), STATION.lat, STATION.lon);
        if (mt.rise) evs.push({ tm: mt.rise.getTime(), type: "rise" });
        if (mt.set) evs.push({ tm: mt.set.getTime(), type: "set" });
    }
    evs.sort((a, b) => a.tm - b.tm);
    const passes = [];
    let curRise = null;
    for (const ev of evs) {
        if (ev.type === "rise") curRise = ev.tm;
        else if (curRise !== null && ev.tm > curRise) {
            passes.push([curRise, ev.tm]);
            curRise = null;
        }
    }
    const moonSample = (t0, t1, n = 60) => {
        const pts = [];
        for (let i = 0; i <= n; i++) {
            const p = moonXY(t0 + (t1 - t0) * i / n);
            if (p) pts.push(p);
        }
        return pts;
    };
    const moonPathD = pts =>
        "M " + pts.map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ");
    // Aktueller Lauf (enthält jetzt) → Mond ist oben
    let curPass = null;
    for (const pr of passes) if (pr[0] <= nowMs && nowMs <= pr[1]) { curPass = pr; break; }
    if (curPass) {
        const [r, s] = curPass;
        const elapsed = moonSample(r, nowMs, 60);
        if (elapsed.length >= 2)
            moon.append(svgEl("path", { d: moonPathD(elapsed), class: "arc-moon-elapsed" }));
        const rest = moonSample(nowMs, s, 40);
        if (rest.length >= 2)
            moon.append(svgEl("path", { d: moonPathD(rest), class: "arc-moon-path" }));
        const mp = SunCalc.getMoonPosition(now, STATION.lat, STATION.lon);
        const [x, y] = domePt(sunAzDeg(mp), mp.altitude, R, cx, cy, k);
        moon.append(svgEl("circle", { cx: x, cy: y, r: 5, class: "arc-moon-dot" }));
    } else {
        // Mond untergegangen: nächster Lauf (Prediction) → gestrichelt
        let nextPass = null;
        for (const pr of passes) if (pr[0] > nowMs) { nextPass = pr; break; }
        if (nextPass) {
            const pts = moonSample(nextPass[0], nextPass[1], 60);
            if (pts.length >= 2)
                moon.append(svgEl("path", { d: moonPathD(pts), class: "arc-moon-predicted" }));
        }
    }
    svg.append(moon);
}

/** Mondauf- und -untergang: nutzt SunCalc.getMoonTimes (exakte Lösung)
    für gestern/heute/morgen (UTC-Tage); bevorzugt Ereignisse, die
    heute (lokal) liegen, sonst das nächstliegende. */
function moonTimesToday(now) {
    const days = [-1, 0, 1].map(o =>
        SunCalc.getMoonTimes(new Date(now.getTime() + o * 86400e3),
                             STATION.lat, STATION.lon, true));
    const todayStr = FMT.date.format(now);
    const pick = key =>
        (days.find(t => t[key] && FMT.date.format(t[key]) === todayStr) ||
         days.find(t => t[key]))?.[key] || null;
    return { rise: pick("rise"), set: pick("set") };
}

/* ------------------------------------------------------------
   Rekorde
   ------------------------------------------------------------ */
let currentRecordScope = "all";

// Strahlungs-Rekorde aus dem 31-Tage-File (radmon31.txt):
// Maximum der Tagesmaxima bzw. Minimum der Tagesmina, mit Datum.
// Scope-unabhängig (kein Monat/Jahr-File vorhanden) – immer angehängt.
function radRecords() {
    const rows = state.rad31 && state.rad31.rows;
    if (!rows) return [];
    let maxR = null, minR = null;
    for (const day in rows) {
        const [mx, mn] = rows[day];
        const d = new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10));
        if (maxR == null || mx > maxR.value)
            maxR = { label: "recRadMax", icon: "☢", unit: "µSv/h", value: mx, date: d, dateOnly: true, decimals: 3 };
        if (minR == null || mn < minR.value)
            minR = { label: "recRadMin", icon: "☢", unit: "µSv/h", value: mn, date: d, dateOnly: true, decimals: 3 };
    }
    return [maxR, minR].filter(Boolean);
}

function renderRecords() {
    if (!state.data) return;
    const recs = state.data.extra.records[currentRecordScope] || [];
    recs.push(...radRecords());
    const grid = $("records-grid");
    grid.innerHTML = recs.map(r => {
        const d = r.decimals != null ? r.decimals : 1;
        const val = r.value == null ? t("noRecordL") :
            `${fmtNum(r.value, d)} ${r.unit}`.trim();
        const date = r.date ? (r.dateOnly ? FMT.date.format(r.date) : FMT.full.format(r.date)) +
            (r.dir != null ? ` (${dirDeg2Compass(r.dir)})` : "") : "";
        return `<div class="record ${r.value == null ? "none" : ""}">
            <span class="record-icon" aria-hidden="true">${r.icon}</span>
            <span class="record-body">
                <span class="record-label">${t(r.label)}</span>
                <div class="record-value">${val}</div>
                ${date ? `<div class="record-date">${date}</div>` : ""}
            </span>
        </div>`;
    }).join("");
}

/* ------------------------------------------------------------
   Daten laden
   ------------------------------------------------------------ */
async function fetchText(url) {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status} bei ${url}`);
    return { text: await res.text(), lastModified: res.headers.get("Last-Modified") };
}

async function refresh() {
    try {
        const [cr, crh, crd, cre] = await Promise.all([
            fetchText(STATION.files.cr),
            fetchText(STATION.files.crh),
            fetchText(STATION.files.crd),
            fetchText(STATION.files.cre)
        ]);
        const changed =
            state.raw.cr !== cr.text || state.raw.crh !== crh.text ||
            state.raw.crd !== crd.text || state.raw.cre !== cre.text;
        state.raw = { cr: cr.text, crh: crh.text, crd: crd.text, cre: cre.text };

        // neueste Last-Modified als "Stand"
        const stamps = [cr, crh, crd, cre]
            .map(f => f.lastModified ? Date.parse(f.lastModified) : 0)
            .filter(v => !isNaN(v));
        state.lastModified = stamps.length ? new Date(Math.max(...stamps)) : new Date();

        if (!changed && state.data) {
            renderFooter();
            return;
        }

        const arrCr = splitWdl(cr.text);
        const arrCrh = splitWdl(crh.text);
        const arrCrd = splitWdl(crd.text);
        const arrCre = splitWdl(cre.text);
        if (arrCr.length < 170 || arrCrh.length < 480 || arrCrd.length < 232 || arrCre.length < 700) {
            throw new Error(t("dataErrFormat"));
        }

        state.data = {
            current: parseCurrent(arrCr),
            hour: parseHour(arrCrh),
            daily: parseDaily(arrCrd),
            extra: parseExtra(arrCre)
        };
        state.ok = true;
        $("status-banner").hidden = true;
        $("live-badge").style.color = "";
        renderAll(state.data, new Date());
        renderFooter();
    } catch (err) {
        state.ok = false;
        const banner = $("status-banner");
        banner.hidden = false;
        $("status-banner-text").textContent =
            t("bannerError") + err.message +
            (state.data ? t("bannerErrorSuffix") : "");
        $("live-badge").style.color = "var(--c-bad)";
    }
}

function renderFooter() {
    const stand = $("footer-stand");
    if (state.lastModified) {
        const ageMin = Math.max(0, Math.round((Date.now() - state.lastModified.getTime()) / 60000));
        const age = ageMin < 1 ? "<1 min" : ageMin + " min";
        stand.textContent = t("footerStand")(FMT.hms.format(state.lastModified), age);
    } else {
        stand.textContent = t("footerWaiting");
    }
    const tag = state.data && state.data.extra.versionTag;
    const m = tag ? tag.match(/(\d+(?:\.\d+)?)\s*!!?\s*$/) : null;
    $("footer-version").textContent = m ? "WeatherDisplay " + m[1] : "";

    // Koordinaten aus config.yaml (4 Dezimalstellen, Punkt)
    const fc = $("footer-coords");
    const hasCoords = !!(STATION.lat || STATION.lon);
    fc.textContent = hasCoords
        ? STATION.lat.toFixed(4) + "°N " + STATION.lon.toFixed(4) + "°" + t("lonSuffix")
        : "";
    $("sep-coords").style.display = hasCoords ? "" : "none";
    $("footer-data").textContent = t("footerData")(Math.round(STATION.refreshMs / 1000));
}

/* ------------------------------------------------------------
   Uhr, Theme, Events
   ------------------------------------------------------------ */
let clockFmt = makeClockFmt();
function makeClockFmt() {
    return new Intl.DateTimeFormat(I18N[state.lang].locale, {
        timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "short"
    });
}
function startClock() {
    const tick = () => { $("header-clock").textContent = clockFmt.format(new Date()); };
    tick();
    setInterval(tick, 1000);
}

function applyTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("wx-theme", t); } catch (e) { /* privat */ }
    if (state.data) {
        const now = new Date();
        renderCharts(state.data, now);
        renderHero(state.data, now); // Sparkline neu zeichnen (Farben)
    }
}

function initTheme() {
    // 1. ?theme=light|dark (geteilter Link), 2. gespeicherte Wahl,
    // 3. ui.defaultTheme aus config.yaml, 4. Systemeinstellung
    let t = null;
    try {
        const q = new URLSearchParams(location.search).get("theme");
        if (q === "light" || q === "dark") t = q;
    } catch (e) { /* ignore */ }
    if (!t) {
        try { t = localStorage.getItem("wx-theme"); } catch (e) { /* privat */ }
    }
    if (t !== "light" && t !== "dark") {
        t = (CFG.ui.defaultTheme === "light" || CFG.ui.defaultTheme === "dark")
            ? CFG.ui.defaultTheme
            : (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    }
    document.documentElement.dataset.theme = t;
}

/* ------------------------------------------------------------
   Sprache (i18n)
   ------------------------------------------------------------ */

/** Füllt den Header (H1 + Subtitle) aus config.yaml.
    Subtitle: Ort · Höhe · QTH-Grid · APRS-Link – leere
    Segmente werden weggelassen, Trenner " · " dazwischen. */
function renderBrand() {
    const lang = state.lang;
    const s = STATION;
    $("brand-name").textContent = s.name[lang] || s.name.de;

    const sub = $("brand-sub");
    while (sub.firstChild) sub.removeChild(sub.firstChild);

    const segs = [];
    const loc = s.location[lang] || s.location.de;
    if (loc) segs.push(document.createTextNode(loc));
    if (s.elev) segs.push(document.createTextNode(s.elev + "\u00A0" + t("elevUnit")));
    if (s.grid) segs.push(document.createTextNode(s.grid));
    if (s.callsign) {
        const wrap = document.createElement("span");
        const a = document.createElement("a");
        a.textContent = s.callsign;
        a.target = "_blank";
        a.rel = "noopener";
        if (s.aprsUrl && /^https:\/\//i.test(s.aprsUrl)) a.href = s.aprsUrl;
        wrap.append("APRS ", a);
        segs.push(wrap);
    }
    segs.forEach((el, i) => {
        if (i) sub.append(" \u00B7 ");
        sub.append(el);
    });
}

function applyLang(lang) {
    if (lang !== "de" && lang !== "en") lang = "de";
    state.lang = lang;
    try { localStorage.setItem("wx-lang", lang); } catch (e) { /* privat */ }

    FMT = makeFormatters(lang);
    clockFmt = makeClockFmt();

    document.querySelectorAll(".lang-btn").forEach(b => {
        const on = b.dataset.lang === lang;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", String(on));
    });

    // Statische Texte (data-i18n), Titel, ARIA
    document.querySelectorAll("[data-i18n]").forEach(el => {
        el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(el => {
        el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });
    // Titel & Meta-Description aus config.yaml (meta.title / meta.description)
    const title = CFG.meta.title[lang] || CFG.meta.title.de;
    document.title = title;
    const metaDesc = CFG.meta.description && (CFG.meta.description[lang] || CFG.meta.description.de);
    const meta = document.querySelector('meta[name="description"]');
    if (meta && metaDesc) meta.setAttribute("content", metaDesc);
    $("live-badge").title = t("liveBadgeTitle")(Math.round(STATION.refreshMs / 1000));
    $("theme-toggle").setAttribute("aria-label", t("themeToggleAria"));
    $("theme-toggle").title = t("themeToggleTitle");
    document.documentElement.lang = lang;

    renderBrand();

    if (state.data) renderAll(state.data, new Date());
    if (state.rad) renderRadChart();
    renderFooter();
}

function initLang() {
    // 1. ?lang=de|en (geteilter Link), 2. gespeicherte Wahl,
    // 3. ui.defaultLang aus config.yaml, 4. Deutsch
    let l = null;
    try {
        const q = new URLSearchParams(location.search).get("lang");
        if (q === "de" || q === "en") l = q;
    } catch (e) { /* ignore */ }
    if (!l) {
        try { l = localStorage.getItem("wx-lang"); } catch (e) { /* privat */ }
    }
    if (l !== "de" && l !== "en") l = (CFG.ui.defaultLang === "en") ? "en" : "de";
    applyLang(l);
}

function showConfigWarning() {
    const banner = $("status-banner");
    const text = $("status-banner-text");
    banner.hidden = false;
    text.textContent = t("configMissing");
}

async function init() {
    // 0. config.yaml laden (Name, Titel, Stationsdaten, Theme, Polling …)
    await WxConfig.load("config.yaml");
    applyConfig();
    if (!WxConfig.fromFile()) showConfigWarning();

    initTheme();
    initLang();
    startClock();

    $("theme-toggle").addEventListener("click", () => {
        applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });

    document.querySelectorAll(".lang-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            if (btn.dataset.lang !== state.lang) applyLang(btn.dataset.lang);
        });
    });

    document.querySelectorAll(".seg-btn[data-rec]").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".seg-btn[data-rec]").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentRecordScope = btn.dataset.rec;
            renderRecords();
        });
    });

    // Tagesübersicht: Modus Temperatur | Strahlung
    document.querySelectorAll(".seg-btn[data-ov]").forEach(btn => {
        btn.addEventListener("click", () => {
            if (btn.dataset.ov === state.ovMode) return;
            state.ovMode = btn.dataset.ov;
            applyOverviewMode();
        });
    });

    let resizeTimer = null;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (state.data) renderHero(state.data, new Date());
        }, 150);
    });

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) { refresh(); loadRad(); loadRad31(); }
    });

    // Sparkline: beim Überfahren Uhrzeit + Temperatur anzeigen
    const sparkCanvas = $("spark-canvas");
    sparkCanvas.addEventListener("pointermove", e => {
        if (!sparkData) return;
        const rect = sparkCanvas.getBoundingClientRect();
        const wpx = sparkCanvas.clientWidth || 600;
        const n = sparkData.values.length;
        const x = e.clientX - rect.left;
        const i = Math.max(0, Math.min(n - 1,
            Math.round((x - 2) / (wpx - 4) * (n - 1))));
        if (i === sparkHoverI) return;
        sparkHoverI = i;
        drawSparkline(sparkData.values, sparkData.now);
        updateSparkTip(i);
    });
    sparkCanvas.addEventListener("pointerleave", () => {
        if (sparkHoverI < 0) return;
        sparkHoverI = -1;
        $("spark-tip").hidden = true;
        if (sparkData) drawSparkline(sparkData.values, sparkData.now);
    });

    refresh();
    loadRad();
    loadRad31();
    setInterval(() => { refresh(); loadRad(); loadRad31(); }, STATION.refreshMs);
}

document.addEventListener("DOMContentLoaded", init);
