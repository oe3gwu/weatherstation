/* Parser-Test: lädt app.js in einer Sandbox und prüft die
   Feldzuordnungen gegen die echten Station-Daten. */
"use strict";
const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname);
const WX = path.join(__dirname, "..");

// --- minimale DOM-Stub ---
const el = () => ({ textContent: "", innerHTML: "", style: {}, classList: { add(){}, remove(){} }, dataset: {}, setAttribute(){}, addEventListener(){}, appendChild(){}, hidden: false });
global.document = {
    addEventListener(){},
    getElementById: el,
    querySelectorAll: () => [],
    documentElement: { dataset: {} },
    hidden: false
};
global.window = { devicePixelRatio: 1, addEventListener(){}, matchMedia: () => ({ matches: false }) };
global.localStorage = { getItem: () => null, setItem(){} };
global.getComputedStyle = () => ({ getPropertyValue: () => "#fff" });
global.SunCalc = require(path.join(WX, "vendor", "suncalc.js"));

let src = fs.readFileSync(path.join(WX, "js", "config.js"), "utf8");
src += "\n" + fs.readFileSync(path.join(WX, "js", "app.js"), "utf8");
src += `\n;globalThis.__t = { splitWdl, parseCurrent, parseHour, parseDaily, parseExtra, parseRecord, hourLabels24, moonTimesToday, moonPhaseName, beaufort, conditionName, dirDeg2Compass, fmtNum, STATION, state, t, WxConfig, applyConfig };\n`;
eval(src);
const T = globalThis.__t;

// Test-Konfiguration: in Produktion kommt sie aus config.yaml,
// hier wird sie explizit gesetzt (inkl. Europe/Vienna für die
// UTC→lokal-Label-Tests).
T.WxConfig.set({
    station: {
        name:     { de: "Wetterstation Karlstift", en: "Weather Station Karlstift" },
        location: { de: "Bad Großpertholz · Waldviertel", en: "Karlstift bei Bad Großpertholz, Waldviertel, Austria" },
        lat: 48.5965, lon: 14.7555, elev: 920,
        grid: "JN78JO", callsign: "OE3GWU-13", tz: "Europe/Vienna"
    },
    ui: { refreshSec: 60 }
});
T.applyConfig();

// --- Daten laden ---
const read = f => fs.readFileSync(path.join(DATA, f), "utf8");
const cr  = T.splitWdl(read("clientrawcr.txt"));
const crh = T.splitWdl(read("clientrawhour.txt"));
const crd = T.splitWdl(read("clientrawcrd.txt"));
const cre = T.splitWdl(read("clientrawcrx.txt"));

let pass = 0, fail = 0;
function eq(label, got, want) {
    const ok = Math.abs(got - want) < 1e-9;
    if (ok) { pass++; console.log(`  ok  ${label} = ${got}`); }
    else    { fail++; console.log(` FAIL ${label}: erwartet ${want}, geliefert ${got}`); }
}
function eqs(label, got, want) {
    const ok = String(got) === String(want);
    if (ok) { pass++; console.log(`  ok  ${label} = ${JSON.stringify(got)}`); }
    else    { fail++; console.log(` FAIL ${label}: erwartet ${JSON.stringify(want)}, geliefert ${JSON.stringify(got)}`); }
}
function truthy(label, v) {
    if (v) { pass++; console.log(`  ok  ${label}`); }
    else   { fail++; console.log(` FAIL ${label}`); }
}

console.log("\n== parseCurrent (clientraw.txt) ==");
const c = T.parseCurrent(cr);
eqs("Länge cr", cr.length, 177);
eq("temp [4]", c.temp, 0.7);
eq("humidity [5]", c.humidity, 99);
eq("baro [6]", c.baro, 1023.7);
eq("windAvg [1]", c.windAvg, 1.1);
eq("windNow [2]", c.windNow, 1.9);
eq("windDir [3]", c.windDir, 4);
eq("windDirAvg [117]", c.windDirAvg, 348);
eq("windAvg10 [158]", c.windAvg10, 1.4);
eq("gustNow [140]", c.gustNow, 1);
eq("gustDayMax [71]", c.gustDayMax, 6.0);
eqs("gustDayMaxTime [135]", c.gustDayMaxTime, "11:03");
eq("tempDayHigh [46]", c.tempDayHigh, 3.0);
eq("tempDayLow [47]", c.tempDayLow, -0.5);
eq("dew [72]", c.dew, 0.6);
eq("feels [130]", c.feels, 0.7);
eq("uv [79]", c.uv, 0.0);
eq("solar [127]", c.solar, cr[127] && parseFloat(cr[127]));
eq("rainDay [7]", c.rainDay, 0.5);
eq("rainMonth [8]", c.rainMonth, parseFloat(cr[8]));
eq("rainYear [9]", c.rainYear, parseFloat(cr[9]));
eq("baroDayHigh [131]", c.baroDayHigh, parseFloat(cr[131]));
eq("baroDayLow [132]", c.baroDayLow, parseFloat(cr[132]));
eqs("condition [49]", c.condition, "Dry");
eqs("conditionName", T.conditionName("Dry"), "Trocken");

console.log("\n== parseHour (clientrawhour.txt) ==");
const h = T.parseHour(crh);
eq("temp[59] = jetzt", h.temp[59], 0.7);
eq("baro[59] = jetzt", h.baro[59], 1023.7);
eq("hum[59] = jetzt", h.humidity[59], 99);
truthy("60 Werte je Serie", h.temp.length === 60 && h.baro.length === 60 && h.solar.length === 60);

console.log("\n== parseDaily (clientrawdaily.txt) ==");
const d = T.parseDaily(crd);
eq("tempHigh[30] = gestern", d.tempHigh[30], 3.3);
truthy("31 Werte je Serie", d.tempHigh.length === 31 && d.tempLow.length === 31 && d.rain.length === 31);

console.log("\n== parseExtra (clientrawextra.txt) ==");
const x = T.parseExtra(cre);
eqs("Länge cre", cre.length, 768);
truthy("temp24: 24 Werte", x.temp24.length === 24);
eq("baro24[23] = jetzt", x.baro24[23], 1023.7);
eq("temp24[23] = jetzt", x.temp24[23], 0.7);
eqs("stamps24[0]", x.stamps24[0], "14:13");
eqs("stamps24[19]", x.stamps24[19], "09:13");
eqs("stamps24[23]", x.stamps24[23], "13:13");
eq("sunHoursToday [696]", x.sunHoursToday, 0.0);
eqs("versionTag [767]", x.versionTag, "!!EWD_console_22.5!!");

console.log("\n== Rekorde (all-time, Start [313]) ==");
const R = label => x.records.all.find(r => r.label === label);
eq("Höchsttemperatur", R("recTempMax").value, 39.3);
eqs("Höchsttemp.-Datum", R("recTempMax").date.toISOString().slice(0, 10), "2022-06-30");
eq("Tiefsttemperatur", R("recTempMin").value, -20.4);
eq("Höchstböe", R("recGustMax").value, 49.6);
eqs("Höchstböe-Datum", R("recGustMax").date.toISOString().slice(0, 10), "2023-04-30");
eq("Max. Regenrate", R("recRainRateMax").value, 10.0);
eq("Min. Luftdruck", R("recBaroMin").value, 849.9);
eq("Max. Luftdruck", R("recBaroMax").value, 1050.5);
eqs("Max. Druck-Datum", R("recBaroMax").date.toISOString().slice(0, 10), "2023-12-15");
eq("Max. Regen (Tag)", R("recRainDayMax").value, 140.7);
eq("Max. Regen (Stunde)", R("recRainHourMax").value, 93.6);
eq("Max. Ø Wind", R("recWindAvgMax").value, 49.6);
eq("Min. Windchill", R("recChillMin").value, -20.4);
eq("Max. Strahlung", R("recSolarMax").value, 996.8);
eqs("Strahlungs-Datum", R("recSolarMax").date.toISOString().slice(0, 10), "2023-06-29");
eq("Max. UV-Index", R("recUvMax").value, 10.0);
eqs("UV-Datum", R("recUvMax").date.toISOString().slice(0, 10), "2023-06-10");
eq("Min. Taupunkt", R("recDewMin").value, -24.6);
eqs("DewLow-Datum", R("recDewMin").date.toISOString().slice(0, 10), "2024-12-27");
truthy("Rekordanzahl = 14", x.records.all.length === 14);
truthy("Monats-/Jahresrekorde da", x.records.month.length === 14 && x.records.year.length === 14);

console.log("\n== hourLabels24 (UTC → lokal) ==");
const labels = T.hourLabels24(x.stamps24, new Date());
truthy("24 Labels", labels.length === 24);
// Formatter ist auf Europe/Vienna gepinnt (Winter = CET = UTC+1):
// 14:13 UTC → 15:13, 13:13 UTC → 14:13 – unabhängig vom Host-TZ
eqs("Label[0] lokal", labels[0], "15:13");
eqs("Label[23] lokal", labels[23], "14:13");

console.log("\n== Sonne & Mond ==");
const now = new Date();
const times = SunCalc.getTimes(now, T.STATION.lat, T.STATION.lon);
truthy("Sunrise/setsunset sind Dates", times.sunrise instanceof Date && times.sunset instanceof Date);
const ms = T.moonTimesToday(now);
truthy("Mondaufgang gefunden", ms.rise instanceof Date);
truthy("Monduntergang gefunden", ms.set instanceof Date);
truthy("Mondaufgang plausibel (±26h um jetzt)", Math.abs(ms.rise - now) < 26 * 3600e3);
truthy("Monduntergang plausibel (±26h um jetzt)", Math.abs(ms.set - now) < 26 * 3600e3);
// Höhe des Mondes per getMoonPosition(date, lat, lng) prüfen
const mAlt = SunCalc.getMoonPosition(now, T.STATION.lat, T.STATION.lon).altitude;
truthy("Mondhöhe plausibel (-90..90°)", mAlt > -1.6 && mAlt < 1.6);
const pos = SunCalc.getPosition(now, T.STATION.lat, T.STATION.lon);
console.log(`  Sonne: Aufgang ${times.sunrise.toISOString()}, Untergang ${times.sunset.toISOString()}, Höhe ${Math.round(pos.altitude * 57.3)}°`);
console.log(`  Mond:  Auf ${ms.rise.toISOString()}, Unt ${ms.set.toISOString()}, Höhe jetzt ${Math.round(mAlt * 57.3)}°`);

console.log("\n== Mondphasen-Namen ==");
// [phase, fraction] → erwarteter Name (Grenzen wie in moonPhaseName)
const cases = [
    [0.00, 0.001, "Neumond"],
    [0.10, 0.25,  "Zunehmende Sichel"],
    [0.25, 0.50,  "Erstes Viertel"],
    [0.37, 0.76,  "Zunehmender Mond"],
    [0.50, 0.999, "Vollmond"],
    [0.63, 0.76,  "Abnehmender Mond"],
    [0.75, 0.50,  "Letztes Viertel"],
    [0.90, 0.25,  "Abnehmende Sichel"]
];
for (const [ph, fr, want] of cases) {
    eqs(`moonPhaseName(${ph}, ${fr})`, T.moonPhaseName(ph, fr), want);
}
// Live-Phase muss gültigen Namen haben (2026-12-04: abnehmende Sichel, ~18 %)
const ill = SunCalc.getMoonIllumination(new Date());
const nameNow = T.moonPhaseName(ill.phase, ill.fraction);
console.log(`  Jetzt: ${(ill.fraction * 100).toFixed(1)} %, Phase ${ill.phase.toFixed(2)} → „${nameNow}“`);
const waxing = ill.phase < 0.5;
truthy("Name passt zur Richtung (zunehmend/abnehmend)",
    (nameNow.startsWith("Zunehmend") ? waxing : nameNow.startsWith("Abnehmend") ? !waxing : true));

console.log("\n== i18n: DE (Standard) ==");
eqs("beaufort(1.4) de", T.beaufort(1.4).name, "Sehr schwacher Wind");
eqs("dirDeg2Compass(4) de", T.dirDeg2Compass(4), "N");
eqs("dirDeg2Compass(90) de", T.dirDeg2Compass(90), "O");
eqs("fmtNum(1023.7) de-AT", T.fmtNum(1023.7, 1), "1\u00A0023,7"); // No-Break-Space

console.log("\n== i18n: EN (Sprachwechsel) ==");
T.state.lang = "en";
eqs("conditionName(Dry) en", T.conditionName("Dry"), "Dry");
eqs("beaufort(1.4) en", T.beaufort(1.4).name, "Light air");
eqs("beaufort(60) en", T.beaufort(60).name, "Hurricane");
eqs("dirDeg2Compass(90) en", T.dirDeg2Compass(90), "E");
eqs("moonPhaseName en", T.moonPhaseName(0.90, 0.25), "Waning Crescent");
eqs("t(sparkTitle) en", T.t("sparkTitle"), "Temperature · last 60 minutes");
eqs("t(recTempMax) en", T.t("recTempMax"), "Highest temperature");
eqs("t(recDewMin) en", T.t("recDewMin"), "Min. dew point");
eqs("fmtNum(1023.7) en-GB", T.fmtNum(1023.7, 1), "1,023.7");
T.state.lang = "de";
eqs("t(recTempMax) de", T.t("recTempMax"), "Höchsttemperatur");
eqs("zurück zu DE", T.conditionName("Dry"), "Trocken");
eqs("fmtNum wieder de-AT", T.fmtNum(1023.7, 1), "1\u00A0023,7");

console.log("\n== config: YAML-Parser (js/config.js) ==");
const Y = T.WxConfig;
const y = Y.parseYaml(`
# Vollkommentar
station:
  name:
    de: "Wetterstation Karlstift"   # Inline-Kommentar
    en: 'Weather Station Karlstift'
  lat: 48.5965
  elev: 920
  flag: true
  off: false
  empty:
  url: "https://aprs.fi/#!z=11&call=a%2FOE3GWU-13"
ui:
  refreshSec: 60
`);
eqs("YAML: Nested 3 Ebenen", y.station.name.de, "Wetterstation Karlstift");
eqs("YAML: Single-Quote", y.station.name.en, "Weather Station Karlstift");
eq("YAML: Float", y.station.lat, 48.5965);
eq("YAML: Int", y.station.elev, 920);
truthy("YAML: true", y.station.flag === true);
truthy("YAML: false", y.station.off === false);
truthy("YAML: leer → null", y.station.empty === null);
eqs("YAML: URL mit # & %", y.station.url, "https://aprs.fi/#!z=11&call=a%2FOE3GWU-13");
eq("YAML: zweites Top-Level", y.ui.refreshSec, 60);
truthy("YAML: ungültige Zeile wirft", (() => {
    try { Y.parseYaml("keine key value zeile"); return false; }
    catch (e) { return true; }
})());

console.log("\n== config: Deep-Merge + Fallback ==");
const merged = Y.deepMerge(JSON.parse(JSON.stringify(Y.DEFAULT)),
    { station: { lat: 48.5, name: { de: "Nur DE" } } });
eq("Merge: Wert override", merged.station.lat, 48.5);
eqs("Merge: Partial-Name DE", merged.station.name.de, "Nur DE");
eqs("Merge: Name EN bleibt Default", merged.station.name.en, "Weather Station");
eqs("Merge: tz bleibt Default", merged.station.tz, "UTC");
eqs("Merge: data.files bleibt Default", merged.data.files.crh, "clientrawhour.txt");
Y.set({ station: { lat: 1, lon: 2 } });
eq("set(): current() aktualisiert", Y.current().station.lat, 1);
Y.set({ station: { location: "Ein Ort für beide" } });
T.applyConfig();
eqs("location als String → DE", T.STATION.location.de, "Ein Ort für beide");
eqs("location als String → EN (identisch)", T.STATION.location.en, "Ein Ort für beide");
Y.set({ station: { location: { de: "DE-Ort", en: "EN-Ort" } } });
T.applyConfig();
eqs("location als Map → DE", T.STATION.location.de, "DE-Ort");
eqs("location als Map → EN", T.STATION.location.en, "EN-Ort");

console.log(`\n==== ${pass} ok, ${fail} FAIL ====`);
process.exit(fail ? 1 : 0);
