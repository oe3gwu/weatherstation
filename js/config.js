/* ============================================================
   config.js – lädt und parst config.yaml
   ------------------------------------------------------------
   Minimaler YAML-Parser für den eingeschränkten Satz, den die
   Konfiguration braucht: verschachtelte Maps (2er-Einrückung),
   Strings (mit/ohne Anführungszeichen), Zahlen, true/false/null,
   Kommentare (#). Keine Arrays, keine Multi-Line-Blöcke.

   Die echte config.yaml liegt bewusst NICHT im Git-Repository
   (siehe .gitignore) – config.example.yaml ist die Vorlage.
   ============================================================ */
"use strict";

const WxConfig = (() => {

    /* --------------------------------------------------------
       Generische Standardwerte (Fallback, wenn config.yaml
       fehlt oder ungültig ist). Bewusst ohne Stationsdaten.
       -------------------------------------------------------- */
    const DEFAULT = {
        station: {
            name:     { de: "Wetterstation", en: "Weather Station" },
            location: { de: "", en: "" },
            lat: 0,
            lon: 0,
            elev: 0,
            grid: "",
            callsign: "",
            aprsUrl: "",
            tz: "UTC"
        },
        meta: {
            title: {
                de: "Wetterstation · Live",
                en: "Weather Station · Live"
            },
            description: {
                de: "Live-Wetterdaten – Temperatur, Wind, Luftdruck, Regen, Sonne und Rekorde.",
                en: "Live weather data – temperature, wind, pressure, rain, sun and records."
            }
        },
        ui: {
            defaultLang: "de",
            defaultTheme: "dark",
            refreshSec: 60
        },
        data: {
            files: {
                cr:  "clientraw.txt",
                crh: "clientrawhour.txt",
                crd: "clientrawdaily.txt",
                cre: "clientrawextra.txt",
                rad: "",
                rad31: ""
            }
        }
    };

    /* --------------------------------------------------------
       YAML-Parser (Subset, siehe Kopfkommentar)
       -------------------------------------------------------- */
    function parseYaml(text) {
        const lines = [];
        for (const raw of String(text).split(/\r?\n/)) {
            // Kommentar entfernen: # am Zeilenanfang oder nach
            // Leerzeichen, außer innerhalb von Anführungszeichen.
            let line = raw;
            let inS = false, inD = false;
            for (let i = 0; i < line.length; i++) {
                const ch = line[i];
                if (ch === "'" && !inD) inS = !inS;
                else if (ch === '"' && !inS) inD = !inD;
                else if (ch === "#" && !inS && !inD &&
                         (i === 0 || line[i - 1] === " " || line[i - 1] === "\t")) {
                    line = line.slice(0, i);
                    break;
                }
            }
            if (!line.trim()) continue;
            const indent = line.length - line.trimStart().length;
            lines.push({ indent, text: line.trim() });
        }
        if (!lines.length) return {};

        function scalar(v) {
            if (v.length >= 2 && v[0] === '"' && v[v.length - 1] === '"') return v.slice(1, -1);
            if (v.length >= 2 && v[0] === "'" && v[v.length - 1] === "'") return v.slice(1, -1);
            if (v === "null" || v === "~") return null;
            if (v === "true") return true;
            if (v === "false") return false;
            if (/^[+-]?\d+$/.test(v)) return parseInt(v, 10);
            if (/^[+-]?\d*\.\d+$/.test(v)) return parseFloat(v);
            return v;
        }

        const KEY = /^([A-Za-z0-9_-]+):\s*(.*)$/;

        function block(i, indent) {
            const obj = {};
            while (i < lines.length && lines[i].indent === indent) {
                const m = lines[i].text.match(KEY);
                if (!m) throw new Error("config: ungültige Zeile: " + lines[i].text);
                const key = m[1];
                const val = m[2];
                if (val === "") {
                    // Entweder Nested-Map (nächste Zeile tiefer eingerückt)
                    // oder leere Schlüssel (null).
                    if (i + 1 < lines.length && lines[i + 1].indent > indent) {
                        const [child, next] = block(i + 1, lines[i + 1].indent);
                        obj[key] = child;
                        i = next;
                    } else {
                        obj[key] = null;
                        i++;
                    }
                } else {
                    obj[key] = scalar(val);
                    i++;
                }
            }
            return [obj, i];
        }

        const [root] = block(0, lines[0].indent);
        return root;
    }

    /* --------------------------------------------------------
       Deep-Merge: extra übersteigt base (nur Objekte verschmelzen)
       -------------------------------------------------------- */
    function deepMerge(base, extra) {
        for (const k of Object.keys(extra || {})) {
            const v = extra[k];
            if (v && typeof v === "object" && !Array.isArray(v) &&
                base[k] && typeof base[k] === "object" && !Array.isArray(base[k])) {
                deepMerge(base[k], v);
            } else if (v !== null && v !== undefined) {
                base[k] = v;
            }
        }
        return base;
    }
    const clone = o => JSON.parse(JSON.stringify(o));

    /* --------------------------------------------------------
       Aktive Konfiguration
       -------------------------------------------------------- */
    const state = {
        config: clone(DEFAULT),
        fromFile: false,
        error: null
    };

    function set(cfg) {
        state.config = deepMerge(clone(DEFAULT), cfg || {});
        state.fromFile = true;
        state.error = null;
    }

    async function load(url = "config.yaml") {
        try {
            const res = await fetch(url, { cache: "no-store" });
            if (!res.ok) throw new Error("HTTP " + res.status);
            const parsed = parseYaml(await res.text());
            if (!parsed || typeof parsed !== "object") throw new Error("leere Datei");
            set(parsed);
        } catch (e) {
            state.config = clone(DEFAULT);
            state.fromFile = false;
            state.error = e;
            console.warn("[config] " + url + " konnte nicht geladen werden (" +
                         (e && e.message ? e.message : e) + ") – Standardwerte aktiv.");
        }
        return state;
    }

    return {
        DEFAULT,
        parseYaml,
        deepMerge,
        current: () => state.config,
        fromFile: () => state.fromFile,
        error: () => state.error,
        set,
        load
    };
})();

if (typeof window !== "undefined") window.WxConfig = WxConfig;
