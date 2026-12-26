// Maç Programı — kaynak sırası:
//   1) fixturedownload.com  : tüm sezon fikstürü + biten maç skorları (anahtarsız, tarih sınırı yok)
//   2) API-Football         : canlı skor/dakika (anahtar varsa, yalnızca dün-bugün-yarın)
//   3) ESPN, TheSportsDB    : yalnızca yukarıdakiler çalışmazsa yedek
// Yayın bağlantıları yalnızca ligin / turnuvanın resmî sayfalarına gider.

// PWA olarak açıldığında chrome.storage API'si olmayabilir. localStorage'a uyumlu bir
// hafif depolama katmanı sağlar, böylece telefon tarayıcısında da tercihler korunur.
if (typeof chrome === "undefined") {
  const storageArea = {
    async get(keys) {
      let names = keys == null ? Object.keys(localStorage) : (Array.isArray(keys) ? keys : [keys]);
      const out = {};
      for (const name of names) {
        const raw = localStorage.getItem(name);
        if (raw !== null) {
          try { out[name] = JSON.parse(raw); } catch (_) { out[name] = raw; }
        }
      }
      return out;
    },
    async set(values) {
      for (const [name, value] of Object.entries(values)) {
        localStorage.setItem(name, JSON.stringify(value));
      }
    },
    async remove(keys) {
      for (const name of (Array.isArray(keys) ? keys : [keys])) localStorage.removeItem(name);
    }
  };
  globalThis.chrome = {
    storage: { local: storageArea },
    runtime: { getManifest: () => ({ version: "2.1.0" }) },
    permissions: {
      contains: async () => false,
      request: async () => false
    }
  };
}

// Katalog. Alanlar: id (iç ad), name, group (filtre panelindeki başlık), link (resmî site),
//   af     : API-Football lig kimliği
//   afRe   : kimlik yerine Türkiye'de lig adıyla eşleşme (alt ligler için)
//   fd     : fixturedownload.com sezon dosyası (tüm sezon fikstürü, anahtarsız)
//   espn   : ESPN yedeği için geçerli kod
const L = (id, name, group, link, o = {}) => ({ id, name, group, link, ...o });
const TFF = "https://www.tff.org", UEFA = "https://www.uefa.com", FIFA = "https://www.fifa.com";
const LEAGUES = [
  // ---- Türkiye ----
  L("tur.1", "Trendyol Süper Lig", "Türkiye", TFF, { af: 203, fd: "super-lig-2026", espn: true }),
  L("tur.2", "TFF 1. Lig", "Türkiye", TFF, { afRe: /^\s*(tff\s*)?1\.\s*lig/i }),
  L("tur.3", "TFF 2. Lig", "Türkiye", TFF, { afRe: /^\s*(tff\s*)?2\.\s*lig/i }),
  L("tur.4", "TFF 3. Lig", "Türkiye", TFF, { afRe: /^\s*(tff\s*)?3\.\s*lig/i }),
  // ---- UEFA kupaları ----
  L("uefa.champions", "UEFA Şampiyonlar Ligi", "UEFA kupaları", UEFA, { af: 2, fd: "champions-league-2026", espn: true }),
  L("uefa.europa", "UEFA Avrupa Ligi", "UEFA kupaları", UEFA, { af: 3, fd: "europa-league-2026", espn: true }),
  L("uefa.europa.conf", "UEFA Konferans Ligi", "UEFA kupaları", UEFA, { af: 848, fd: "conference-league-2026", espn: true }),
  // ---- Milli takımlar (kimlik 1 ve 5 API-Football sayfasında doğrulandı; 10, 4, 32, 960 doğrulanmadı) ----
  L("uefa.nations", "UEFA Uluslar Ligi", "Milli takımlar", UEFA, { af: 5, fd: "nations-league-2026", espn: true }),
  L("fifa.friendly", "Milli Hazırlık Maçları", "Milli takımlar", TFF, { af: 10, espn: true }),
  L("fifa.worldq.uefa", "Dünya Kupası Elemeleri (Avrupa)", "Milli takımlar", FIFA, { af: 32, espn: true }),
  L("uefa.euroq", "EURO Elemeleri", "Milli takımlar", UEFA, { af: 960, espn: true }),
  L("fifa.world", "FIFA Dünya Kupası", "Milli takımlar", FIFA, { af: 1, espn: true }),
  L("uefa.euro", "UEFA EURO", "Milli takımlar", UEFA, { af: 4, espn: true }),
  // ---- Avrupa 1. ligleri (API-Football kimlikleri hafızadan, Türkiye ve büyük 5 lig dışında doğrulanmadı) ----
  L("eng.1", "İngiltere Premier Lig", "Avrupa 1. ligleri", "https://www.premierleague.com", { af: 39, fd: "epl-2026", espn: true }),
  L("esp.1", "İspanya La Liga", "Avrupa 1. ligleri", "https://www.laliga.com", { af: 140, fd: "la-liga-2026", espn: true }),
  L("ita.1", "İtalya Serie A", "Avrupa 1. ligleri", "https://www.legaseriea.it", { af: 135, fd: "serie-a-2026", espn: true }),
  L("ger.1", "Almanya Bundesliga", "Avrupa 1. ligleri", "https://www.bundesliga.com", { af: 78, fd: "bundesliga-2026", espn: true }),
  L("fra.1", "Fransa Ligue 1", "Avrupa 1. ligleri", "https://www.ligue1.com", { af: 61, fd: "ligue-1-2026", espn: true }),
  L("ned.1", "Hollanda Eredivisie", "Avrupa 1. ligleri", "https://www.eredivisie.nl", { af: 88, fd: "eredivisie-2026", espn: true }),
  L("por.1", "Portekiz Primeira Liga", "Avrupa 1. ligleri", "https://www.ligaportugal.pt", { af: 94, fd: "primeira-liga-2026", espn: true }),
  L("bel.1", "Belçika Pro Lig", "Avrupa 1. ligleri", "https://www.proleague.be", { af: 144 }),
  L("sco.1", "İskoçya Premiership", "Avrupa 1. ligleri", "https://spfl.co.uk", { af: 179, fd: "scottish-premiership-2026" }),
  L("gre.1", "Yunanistan Super Lig", "Avrupa 1. ligleri", null, { af: 197 }),
  L("rus.1", "Rusya Premier Lig", "Avrupa 1. ligleri", null, { af: 235 }),
  L("aut.1", "Avusturya Bundesliga", "Avrupa 1. ligleri", null, { af: 218 }),
  L("sui.1", "İsviçre Super Lig", "Avrupa 1. ligleri", null, { af: 207 }),
  L("den.1", "Danimarka Superliga", "Avrupa 1. ligleri", null, { af: 119 }),
  L("nor.1", "Norveç Eliteserien", "Avrupa 1. ligleri", null, { af: 103 }),
  L("swe.1", "İsveç Allsvenskan", "Avrupa 1. ligleri", null, { af: 113 }),
  L("pol.1", "Polonya Ekstraklasa", "Avrupa 1. ligleri", null, { af: 106 }),
  L("cze.1", "Çekya 1. Lig", "Avrupa 1. ligleri", null, { af: 345 }),
  L("ukr.1", "Ukrayna Premier Lig", "Avrupa 1. ligleri", null, { af: 333 }),
  L("cro.1", "Hırvatistan HNL", "Avrupa 1. ligleri", null, { af: 210 }),
  L("srb.1", "Sırbistan Süper Lig", "Avrupa 1. ligleri", null, { af: 286 }),
  L("rou.1", "Romanya Liga 1", "Avrupa 1. ligleri", null, { af: 283 }),
  L("hun.1", "Macaristan NB I", "Avrupa 1. ligleri", null, { af: 271 }),
  L("bul.1", "Bulgaristan 1. Lig", "Avrupa 1. ligleri", null, { af: 172 }),
  L("cyp.1", "Kıbrıs 1. Lig", "Avrupa 1. ligleri", null, { af: 318 }),
  L("isr.1", "İsrail Ligat ha'Al", "Avrupa 1. ligleri", null, { af: 383 }),
  // ---- Amerika 1. ligleri ----
  L("bra.1", "Brezilya Serie A", "Amerika 1. ligleri", "https://www.cbf.com.br", { af: 71 }),
  L("arg.1", "Arjantin Liga Profesional", "Amerika 1. ligleri", null, { af: 128 }),
  L("usa.1", "ABD MLS", "Amerika 1. ligleri", "https://www.mlssoccer.com", { af: 253 }),
  L("mex.1", "Meksika Liga MX", "Amerika 1. ligleri", null, { af: 262 }),
  // ---- Asya, Okyanusya, Afrika 1. ligleri ----
  L("jpn.1", "Japonya J1 Lig", "Asya ve diğer 1. ligler", "https://www.jleague.co", { af: 98 }),
  L("kor.1", "Güney Kore K Lig 1", "Asya ve diğer 1. ligler", null, { af: 292 }),
  L("chn.1", "Çin Süper Lig", "Asya ve diğer 1. ligler", null, { af: 169 }),
  L("sau.1", "Suudi Arabistan Pro Lig", "Asya ve diğer 1. ligler", null, { af: 307 }),
  L("aus.1", "Avustralya A-League", "Asya ve diğer 1. ligler", null, { af: 188, fd: "aleague-men-2026" }),
  L("egy.1", "Mısır Premier Lig", "Asya ve diğer 1. ligler", null, { af: 233 })
];

// Kataloğdan türetilen eşlemeler
const AF_IDS = {}, FD_SLUGS = {};
for (const l of LEAGUES) { if (l.af) AF_IDS[l.id] = l.af; if (l.fd) FD_SLUGS[l.id] = l.fd; }

const DEFAULT_SELECTED = LEAGUES.map((l) => l.id);

const state = {
  date: new Date(),
  mode: "league",
  selected: new Set(DEFAULT_SELECTED),
  apiKey: "",
  forceRefresh: false,
  matches: []
};

const $ = (id) => document.getElementById(id);

function ymd(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

function sameDay(a, b) { return ymd(a) === ymd(b); }

function dateLabel(d) {
  const label = d.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });
  return sameDay(d, new Date()) ? `Bugün · ${label}` : label;
}

// Maçın günü: Bugün / Yarın / Dün, değilse "17 Kas Sal"
function dayLabel(iso) {
  const d = new Date(iso), now = new Date();
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86400000);
  if (diff === 0) return "Bugün";
  if (diff === 1) return "Yarın";
  if (diff === -1) return "Dün";
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short", weekday: "short" });
}

// Başlamamış maç için başlamasına ne kadar kaldığı
function countdown(iso) {
  const ms = new Date(iso) - new Date();
  if (ms <= 0) return "Bekleniyor"; // saati geçmiş ama henüz başladı denmemiş (gecikme)
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} dk sonra`;
  if (min < 24 * 60) {
    const h = Math.floor(min / 60), r = min % 60;
    return r ? `${h} sa ${r} dk sonra` : `${h} sa sonra`;
  }
  return `${Math.floor(min / (24 * 60))} gün sonra`;
}

function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

async function load() {
  const list = $("list");
  $("dateLabel").textContent = dateLabel(state.date);
  list.replaceChildren(msg("Yükleniyor…"));

  const leagues = LEAGUES.filter((l) => state.selected.has(l.id));
  if (!leagues.length) { list.replaceChildren(msg("En az bir lig seç.")); return; }

  const errors = [];
  const notes = [];
  state.needPerm = false;
  const force = state.forceRefresh;

  // 1) Ana kaynak: tüm sezon fikstürü (fixturedownload.com). Anahtar ve tarih sınırı yok.
  const fd = await loadFixtures(leagues, force);
  let outcome = { ok: fd.ok, matches: fd.matches, failed: fd.failed };
  if (fd.error) errors.push(`Fikstür: ${fd.error}`);

  // 2) Canlı skor ve durum: API-Football (anahtar varsa ve gün ücretsiz pencerenin içindeyse).
  //    API'nin getirdiği liglerde onun verisi, fikstürün yerine geçer; diğer ligler fikstürden kalır.
  const inWindow = isInFreeWindow(state.date);
  let apiCovered = new Set();
  if (state.apiKey && inWindow) {
    state.forceRefresh = force; // loadApiFootball bayrağı okuyup sıfırlıyor
    const af = await loadApiFootball(leagues);
    if (af.ok) {
      apiCovered = new Set(af.matches.map((m) => m.league.id));
      outcome = { ok: true, matches: mergeByLeague(outcome.matches, af.matches), failed: fd.failed };
    } else if (af.api) {
      notes.push("Canlı skor alınamadı: " + apiMessage(af.error));
    } else errors.push(`API-Football: ${af.error}`);
  }
  state.forceRefresh = false;
  if (!state.apiKey) notes.push("Canlı skor için ⚙ butonundan API-Football anahtarı girebilirsin.");
  else if (!inWindow) notes.push("Canlı skor ve dakika bilgisi yalnızca dün, bugün ve yarın için var.");

  // Tam sezon takvimi olmayan ligler yalnızca dün-bugün-yarın için (API anahtarıyla) görünür
  const missing = leagues.filter((l) => !FD_SLUGS[l.id] && !apiCovered.has(l.id));
  if (missing.length && !(state.apiKey && inWindow)) {
    notes.push(`${missing.length} ligin tam sezon takvimi ücretsiz kaynakta yok (Türkiye 1., 2., 3. Lig dahil); bunlar yalnızca dün, bugün ve yarın için API-Football anahtarıyla görünür.`);
  }
  state.notes = notes;

  // 3) Hiçbir kaynak çalışmadıysa eski yedekler: ESPN, sonra TheSportsDB
  if (!outcome.ok) {
    const espn = await loadEspn(leagues.filter((l) => l.espn));
    if (espn.ok) outcome = espn;
    else outcome = { ok: false, matches: [], failed: leagues.length, error: espn.error };
  }
  if (!outcome.ok && outcome.failed === leagues.length) {
    errors.push(`ESPN: ${outcome.error}`);
    let granted = false;
    try { granted = await chrome.permissions.contains({ origins: [SPORTSDB_ORIGIN] }); } catch (e) { granted = false; }
    if (!granted) {
      state.needPerm = true;
      errors.push("TheSportsDB: erişim izni verilmemiş");
      outcome = { matches: [], failed: leagues.length };
    } else {
      const alt = await loadSportsDb(leagues);
      if (alt.ok) { outcome = alt; }
      else { errors.push(`TheSportsDB: ${alt.error}`); outcome = { matches: [], failed: leagues.length }; }
    }
  }

  state.matches = outcome.matches;
  state.lastError = errors.join(" | ");
  render(outcome.failed);
}

// ---- Ana kaynak: fixturedownload.com (tüm sezon fikstürü + biten maç skorları, anahtarsız JSON) ----
// Slug'lar sitenin kendi sayfasından / yanıtlarından doğrulandı (La Liga, Ligue 1, Eredivisie, Primeira
// sayfadaki bağlantılardan alındı, tek tek açılıp denenmedi).
// FD_SLUGS katalogdan türetilir (yukarıda).
const FD_TTL = 3 * 3600 * 1000; // sezon dosyası 3 saat saklanır; ↻ ile zorla yenilenir

// Kaynakta aksansız yazılan Türk takımlarını düzgün göster
const NAME_MAP = {
  "Kasimpasa": "Kasımpaşa", "Gençlerbirligi": "Gençlerbirliği",
  "Istanbul Basaksehir": "İstanbul Başakşehir", "Besiktas": "Beşiktaş", "Gaziantep": "Gaziantep FK",
  "Man Utd": "Manchester United", "Man City": "Manchester City"
};
const normName = (n) => NAME_MAP[n] || n;

function fdRows(json) {
  if (!Array.isArray(json)) throw new Error("beklenmeyen yanıt");
  return json
    .filter((r) => r && r.DateUtc && r.HomeTeam && r.AwayTeam)
    .map((r) => [
      String(r.DateUtc).replace(" ", "T"), r.HomeTeam, r.AwayTeam,
      r.HomeTeamScore ?? null, r.AwayTeamScore ?? null, r.RoundNumber ?? null, r.Group ?? null
    ]);
}

async function fetchFdSeason(slug) {
  let lastErr;
  for (const url of [`https://fixturedownload.com/feed/json/${slug}`, `https://fixturedownload.com/view/json/${slug}`]) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      return fdRows(JSON.parse(await res.text()));
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

// Maç başladı mı / bitti mi: kaynakta canlı durum yok, skor ve saatten çıkarıyoruz
function fdStatus(iso, hs, as) {
  if (hs !== null && as !== null) return { state: "post", detail: "" };
  const since = Date.now() - new Date(iso).getTime();
  if (since < 0) return { state: "pre", detail: "" };
  if (since < 150 * 60000) return { state: "unk", detail: "Başlamış olabilir" };
  return { state: "unk", detail: "Skor bekleniyor" };
}

async function loadFixtures(leagues, force) {
  const wanted = leagues.filter((l) => FD_SLUGS[l.id]);
  if (!wanted.length) return { ok: true, matches: [], failed: 0 };

  let cache = {};
  try { cache = await chrome.storage.local.get(wanted.map((l) => "fd_" + FD_SLUGS[l.id])); } catch (e) { cache = {}; }

  const results = await Promise.allSettled(wanted.map(async (lg) => {
    const key = "fd_" + FD_SLUGS[lg.id];
    let c = cache[key];
    if (force || !c || !(Date.now() < c.exp)) {
      try {
        const rows = await fetchFdSeason(FD_SLUGS[lg.id]);
        c = { exp: Date.now() + FD_TTL, rows };
        try { await chrome.storage.local.set({ [key]: c }); } catch (e) { /* önbellek yoksa sorun değil */ }
      } catch (e) {
        if (!c) throw e; // ağ yoksa eski önbellek bile işe yarar
      }
    }
    const day = isoOf(state.date);
    return c.rows
      .filter((r) => isoOf(new Date(r[0])) === day)
      .map((r) => {
        const st = fdStatus(r[0], r[3], r[4]);
        return {
          league: lg, date: r[0], home: normName(r[1]), away: normName(r[2]),
          homeScore: r[3], awayScore: r[4], state: st.state, detail: st.detail,
          round: r[6] ? "Grup " + String(r[6]).replace(/^Group\s*/i, "") : (r[5] ? `${r[5]}. hafta` : "")
        };
      });
  }));

  const rejected = results.filter((r) => r.status === "rejected");
  return {
    ok: rejected.length < wanted.length,
    matches: results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])),
    failed: rejected.length,
    error: rejected.length ? String((rejected[0].reason && rejected[0].reason.message) || rejected[0].reason) : ""
  };
}

// Aynı lig için iki kaynak varsa canlı kaynağın verisi geçerli olur (takım adı eşleştirmesi gerekmez)
function mergeByLeague(base, live) {
  const covered = new Set(live.map((m) => m.league.id));
  return base.filter((m) => !covered.has(m.league.id)).concat(live);
}

function isInFreeWindow(d) {
  const r = freeRange(), iso = isoOf(d);
  return iso >= r.from && iso <= r.to;
}

async function loadEspn(leagues) {
  const day = ymd(state.date);
  const results = await Promise.allSettled(
    leagues.map(async (lg) => {
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.id}/scoreboard?dates=${day}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      return (data.events || []).map((ev) => toMatch(ev, lg));
    })
  );
  const rejected = results.filter((r) => r.status === "rejected");
  return {
    ok: rejected.length < leagues.length,
    matches: results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])),
    failed: rejected.length,
    error: rejected.length ? String((rejected[0].reason && rejected[0].reason.message) || rejected[0].reason) : ""
  };
}

const SPORTSDB_ORIGIN = "https://www.thesportsdb.com/*";

// API-Football (api-sports.io): ücretsiz plan günde 100 istek. Tek istek günün tüm maçlarını getirir.
// AF_IDS katalogdan türetilir (yukarıda).

// Önbellek süresi: veri ne kadar değişebilirse o kadar kısa.
//  - geçmiş gün, tüm maçlar bitmiş  -> 7 gün (sonuç değişmez)
//  - bugün, canlı maç var           -> 2 dk
//  - bugün, canlı maç yok           -> 15 dk
//  - gelecek gün                    -> 12 saat
// Ayrıca hiçbir kayıt günün ilk maçının başlangıcından sonra geçerli kalmaz,
// böylece "Başlamadı" yazısı maç başladıktan sonra takılı kalmaz.
function cacheExpiry(iso, fixtures) {
  const MIN = 60 * 1000, H = 60 * MIN;
  const p = (n) => String(n).padStart(2, "0");
  const t = new Date();
  const todayIso = `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())}`;
  const PRE = ["NS", "TBD"];
  const FINAL = ["FT", "AET", "PEN", "CANC", "AWD", "WO", "PST", "ABD"];
  const status = (f) => (f.fixture.status && f.fixture.status.short) || "NS";
  const anyLive = fixtures.some((f) => !PRE.includes(status(f)) && !FINAL.includes(status(f)));
  const allDone = fixtures.every((f) => FINAL.includes(status(f)));

  let ttl;
  if (iso < todayIso) ttl = allDone ? 7 * 24 * H : 5 * MIN;
  else if (iso === todayIso) ttl = anyLive ? 2 * MIN : 15 * MIN;
  else ttl = 12 * H;

  const now = Date.now();
  const first = Math.min(...fixtures.map((f) => new Date(f.fixture.date).getTime()));
  return Math.min(now + ttl, first > now ? first : Infinity);
}

const pad2 = (n) => String(n).padStart(2, "0");
function isoOf(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
function fromIso(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function shiftIso(s, n) { const d = fromIso(s); d.setDate(d.getDate() + n); return isoOf(d); }

// API-Football ücretsiz planı: sunucunun (UTC) dünü, bugünü ve yarını
function freeRange() {
  const u = new Date();
  const base = Date.UTC(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
  const f = (ms) => new Date(ms).toISOString().slice(0, 10);
  return { from: f(base - 86400000), to: f(base + 86400000) };
}

function apiMessage(err) {
  if (/do not have access to this date/i.test(err)) {
    const m = err.match(/from (\d{4})-(\d\d)-(\d\d) to (\d{4})-(\d\d)-(\d\d)/);
    const range = m ? ` Şu an izin verilen aralık: ${m[3]}.${m[2]} – ${m[6]}.${m[5]}.` : "";
    return "Ücretsiz plan yalnızca dün, bugün ve yarının maçlarını veriyor; bu tarih planın dışında." + range;
  }
  if (/request limit/i.test(err)) return "API-Football günlük istek limitine ulaşıldı. Yarın yeniden dene.";
  if (/application key|api key|token/i.test(err)) return "API anahtarı geçersiz görünüyor. ⚙ ile yeniden gir.";
  return "API-Football: " + err;
}

const isTR = (c) => /^t(u|ü)rk(ey|iye)$/i.test(String(c || ""));

// Lig eşleşmesi: kimlikle, Türkiye alt ligleri için ülke + lig adıyla
function afMatches(lg, f) {
  const x = (f && f.league) || {};
  if (lg.afRe) return isTR(x.country) && lg.afRe.test(String(x.name || ""));
  return !!lg.af && x.id === lg.af;
}

// Önbelleğe yalnızca kullanılan alanlar yazılır
function slimFixture(f) {
  return {
    fixture: { date: f.fixture.date, status: { short: f.fixture.status && f.fixture.status.short, elapsed: f.fixture.status && f.fixture.status.elapsed } },
    league: { id: f.league.id, name: f.league.name, country: f.league.country, round: f.league.round },
    teams: { home: { name: f.teams.home.name }, away: { name: f.teams.away.name } },
    goals: { home: f.goals.home, away: f.goals.away }
  };
}

function apiRound(r) {
  const m = String(r || "").match(/(\d+)\s*$/);
  return m ? `${m[1]}. hafta` : "";
}

async function loadApiFootball(leagues) {
  try {
    const d = state.date;
    const p = (n) => String(n).padStart(2, "0");
    const iso = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const ckey = `af3_${iso}`; // af3: katalog genişleyince eski önbellek geçersiz oldu

    const force = state.forceRefresh;
    state.forceRefresh = false;
    let fixtures = null;
    if (!force) {
      try {
        const c = (await chrome.storage.local.get(ckey))[ckey];
        if (c && Date.now() < c.exp) fixtures = c.data; // süre dolmadıysa önbellekten (günlük limit için)
      } catch (e) { /* önbellek yoksa sorun değil */ }
    }

    if (!fixtures) {
      const res = await fetch(
        `https://v3.football.api-sports.io/fixtures?date=${iso}&timezone=${encodeURIComponent(tz)}`,
        { headers: { "x-apisports-key": state.apiKey } }
      );
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const errs = Array.isArray(data.errors) ? data.errors : Object.values(data.errors || {});
      if (errs.length) { const er = new Error(errs.join("; ").slice(0, 200)); er.api = true; throw er; }
      fixtures = (data.response || []).filter((f) => LEAGUES.some((lg) => afMatches(lg, f))).map(slimFixture);
      try {
        await chrome.storage.local.set({ [ckey]: { exp: cacheExpiry(iso, fixtures), data: fixtures } });
        // bir günden eski süresi dolmuş kayıtları temizle
        const all = await chrome.storage.local.get(null);
        const old = Object.keys(all).filter((k) => /^af\d?_/.test(k) && all[k] && all[k].exp < Date.now() - 24 * 3600 * 1000);
        if (old.length) await chrome.storage.local.remove(old);
      } catch (e) { /* önemsiz */ }
    }

    const PRE = ["NS", "TBD", "PST", "CANC", "SUSP", "ABD", "AWD", "WO"];
    const POST = ["FT", "AET", "PEN"];
    const matches = [];
    for (const lg of leagues) {
      for (const f of fixtures) {
        if (!afMatches(lg, f)) continue;
        const st = (f.fixture.status && f.fixture.status.short) || "NS";
        const el = f.fixture.status && f.fixture.status.elapsed;
        matches.push({
          league: lg,
          date: f.fixture.date,
          home: f.teams.home.name,
          away: f.teams.away.name,
          homeScore: f.goals.home,
          awayScore: f.goals.away,
          state: PRE.includes(st) ? "pre" : POST.includes(st) ? "post" : "in",
          detail: el ? `${el}'` : st,
          round: apiRound(f.league.round),
          apiName: `${f.league.country || ""} · ${f.league.name || ""}`
        });
      }
    }
    return { ok: true, matches, failed: 0 };
  } catch (e) {
    return { ok: false, api: !!e.api, error: String(e.message || e) };
  }
}

// TheSportsDB: herkese açık test anahtarı ("123") ile günün futbol maçları (eski "3" anahtarı kapatıldı)
const SPORTSDB_IDS = {
  "tur.1": ["4339", "Turkish Super Lig"],
  "uefa.champions": ["4480", "UEFA Champions League"],
  "uefa.europa": ["4481", "UEFA Europa League"],
  "uefa.europa.conf": ["5071", "UEFA Europa Conference League"],
  "eng.1": ["4328", "English Premier League"],
  "esp.1": ["4335", "Spanish La Liga"],
  "ita.1": ["4332", "Italian Serie A"],
  "ger.1": ["4331", "German Bundesliga"],
  "fra.1": ["4334", "French Ligue 1"],
  "ned.1": ["4337", "Dutch Eredivisie"],
  "por.1": ["4344", "Portuguese Primeira Liga"]
};

function sdbState(status) {
  const s = String(status || "").trim();
  if (!s || /not started|^ns$|scheduled|postponed|cancel/i.test(s)) return { state: "pre", detail: "" };
  if (/finish|^ft$|^aet$|^pen$|after/i.test(s)) return { state: "post", detail: "" };
  return { state: "in", detail: s };
}

async function loadSportsDb(leagues) {
  try {
    const d = state.date;
    const p = (n) => String(n).padStart(2, "0");
    const iso = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const res = await fetch(`https://www.thesportsdb.com/api/v1/json/123/eventsday.php?d=${iso}&s=Soccer`);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const raw = await res.text();
    let data;
    try { data = JSON.parse(raw); }
    catch (e) { throw new Error("JSON değil: " + raw.slice(0, 90)); }
    const events = data.events || [];
    const matches = [];
    for (const lg of leagues) {
      const [id, name] = SPORTSDB_IDS[lg.id] || [];
      for (const ev of events) {
        if (ev.idLeague !== id && ev.strLeague !== name) continue;
        let ts = ev.strTimestamp || (ev.dateEvent && ev.strTime ? `${ev.dateEvent}T${ev.strTime}` : "");
        if (!ts) continue;
        if (!/[zZ]|[+-]\d\d:?\d\d$/.test(ts)) ts += "Z"; // TheSportsDB saatleri UTC
        const st = sdbState(ev.strStatus);
        matches.push({
          league: lg,
          date: ts,
          home: ev.strHomeTeam || "?",
          away: ev.strAwayTeam || "?",
          homeScore: ev.intHomeScore,
          awayScore: ev.intAwayScore,
          state: st.state,
          detail: st.detail
        });
      }
    }
    return { ok: true, matches, failed: 0 };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
}

function toMatch(ev, lg) {
  const comp = (ev.competitions && ev.competitions[0]) || {};
  const cs = comp.competitors || [];
  const home = cs.find((c) => c.homeAway === "home") || cs[0] || {};
  const away = cs.find((c) => c.homeAway === "away") || cs[1] || {};
  const st = (ev.status && ev.status.type) || {};
  return {
    league: lg,
    date: ev.date,
    home: (home.team && home.team.displayName) || "?",
    away: (away.team && away.team.displayName) || "?",
    homeScore: home.score,
    awayScore: away.score,
    state: st.state,              // pre | in | post
    detail: st.shortDetail || ""
  };
}

function msg(text) {
  const d = document.createElement("div");
  d.className = "msg";
  d.textContent = text;
  return d;
}

function matchRow(m, showLeague) {
  const row = document.createElement("div");
  row.className = "match";
  if (m.apiName) row.title = m.apiName;

  const time = document.createElement("div");
  time.className = "time";
  const hhmm = document.createElement("div");
  hhmm.textContent = fmtTime(m.date);
  const dl = document.createElement("div");
  dl.className = "tag";
  dl.textContent = dayLabel(m.date);
  time.append(hhmm, dl);

  const teams = document.createElement("div");
  teams.className = "teams";
  const started = m.state === "in" || m.state === "post";
  for (const [name, score] of [[m.home, m.homeScore], [m.away, m.awayScore]]) {
    const line = document.createElement("div");
    const n = document.createElement("span");
    n.textContent = name;
    line.append(n);
    if (started) {
      const s = document.createElement("span");
      s.className = "score";
      s.textContent = score ?? "";
      line.append(s);
    }
    teams.append(line);
  }
  const tagParts = [];
  if (showLeague) tagParts.push(m.league.name);
  if (m.round) tagParts.push(m.round);
  if (tagParts.length) {
    const t = document.createElement("div");
    t.className = "tag";
    t.textContent = tagParts.join(" · ");
    teams.append(t);
  }

  const badge = document.createElement("span");
  badge.className = "badge";
  if (m.state === "in") { badge.classList.add("live"); badge.textContent = "CANLI " + (m.detail || ""); }
  else if (m.state === "post") { badge.textContent = "Bitti"; }
  else if (m.state === "unk") { badge.textContent = m.detail || "Skor bekleniyor"; }
  else { badge.textContent = countdown(m.date); }

  row.append(time, teams, badge);
  return row;
}

function render(failedCount) {
  const list = $("list");
  list.replaceChildren();

  const sorted = [...state.matches].sort((a, b) => new Date(a.date) - new Date(b.date));

  if (!sorted.length) {
    list.append(msg("Bu gün için seçili liglerde maç yok."));
  } else if (state.mode === "time") {
    const wrap = document.createElement("div");
    wrap.className = "league";
    sorted.forEach((m) => wrap.append(matchRow(m, true)));
    list.append(wrap);
  } else {
    for (const lg of LEAGUES) {
      const ms = sorted.filter((m) => m.league.id === lg.id);
      if (!ms.length) continue;
      const sec = document.createElement("section");
      sec.className = "league";
      const h = document.createElement("h2");
      const title = document.createElement("span");
      title.textContent = lg.name;
      h.append(title);
      if (lg.link) {
        const a = document.createElement("a");
        a.href = lg.link; a.target = "_blank"; a.rel = "noopener";
        a.textContent = "Resmî site ↗";
        h.append(a);
      }
      sec.append(h);
      ms.forEach((m) => sec.append(matchRow(m, false)));
      list.append(sec);
    }
  }

  for (const n of state.notes || []) {
    const el = document.createElement("div");
    el.className = "tag";
    el.style.cssText = "padding:8px 0 0;text-align:center";
    el.textContent = n;
    list.append(el);
  }

  if (failedCount) {
    list.append(msg(`${failedCount} lig yüklenemedi, bağlantını kontrol et.`));
    const detail = msg(`Hata ayrıntısı: ${state.lastError || "bilinmiyor"}`);
    detail.className = "tag msg";
    list.append(detail);
    if (state.needPerm) {
      const btn = document.createElement("button");
      btn.textContent = "Yedek kaynak (TheSportsDB) için izin ver";
      btn.style.width = "100%";
      btn.onclick = async () => {
        try {
          const ok = await chrome.permissions.request({ origins: [SPORTSDB_ORIGIN] });
          if (ok) load();
        } catch (e) {
          detail.textContent = "İzin isteği başarısız: " + (e.message || e);
        }
      };
      list.append(btn);
    }
  }
}

function buildFilters() {
  const box = $("filters");
  box.replaceChildren();

  const bar = document.createElement("div");
  bar.style.cssText = "grid-column:1/-1;display:flex;gap:6px";
  const presets = [
    ["Hepsi", () => { state.selected = new Set(LEAGUES.map((l) => l.id)); }],
    ["Hiçbiri", () => { state.selected = new Set(); }],
    ["Sadece Türkiye", () => { state.selected = new Set(LEAGUES.filter((l) => l.group === "Türkiye").map((l) => l.id)); }]
  ];
  for (const [txt, fn] of presets) {
    const b = document.createElement("button");
    b.textContent = txt;
    b.style.cssText = "flex:1;padding:3px 6px;font-size:11px";
    b.onclick = () => { fn(); save(); buildFilters(); load(); };
    bar.append(b);
  }
  box.append(bar);

  let last = null;
  for (const lg of LEAGUES) {
    if (lg.group !== last) {
      last = lg.group;
      const h = document.createElement("div");
      h.style.cssText = "grid-column:1/-1;margin-top:6px;font-size:11px;font-weight:600;color:#8fa3b8;text-transform:uppercase;letter-spacing:.04em";
      h.textContent = lg.group;
      box.append(h);
    }
    const label = document.createElement("label");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = state.selected.has(lg.id);
    cb.addEventListener("change", () => {
      cb.checked ? state.selected.add(lg.id) : state.selected.delete(lg.id);
      save();
      load();
    });
    label.append(cb, document.createTextNode(lg.name));
    box.append(label);
  }
}

function setMode(mode) {
  state.mode = mode;
  $("modeLeague").classList.toggle("active", mode === "league");
  $("modeTime").classList.toggle("active", mode === "time");
  save();
  render(0);
}

function shiftDay(n) {
  const d = new Date(state.date);
  d.setDate(d.getDate() + n);
  state.date = d;
  load();
}

function save() {
  try {
    chrome.storage.local.set({ selected: [...state.selected], mode: state.mode, selVer: 3 });
  } catch (e) { /* storage yoksa sorun değil */ }
}

async function init() {
  try {
    const s = await chrome.storage.local.get(["selected", "mode", "apiKey", "selVer"]);
    if (typeof s.apiKey === "string") state.apiKey = s.apiKey;
    if (Array.isArray(s.selected) && s.selected.length) {
      state.selected = new Set(s.selected);
      // Katalog genişleyince (v2.1) yeni ligler bir kez otomatik seçilir; sonra istediğini kapatabilirsin
      if ((s.selVer || 1) < 3) LEAGUES.forEach((l) => state.selected.add(l.id));
    }
    if (s.mode === "time" || s.mode === "league") state.mode = s.mode;
  } catch (e) { /* ilk açılış */ }

  try { $("ver").textContent = "v" + chrome.runtime.getManifest().version; } catch (e) { /* önemsiz */ }
  $("prev").onclick = () => shiftDay(-1);
  $("next").onclick = () => shiftDay(1);
  $("today").onclick = () => { state.date = new Date(); load(); };
  $("refresh").onclick = () => { state.forceRefresh = true; load(); };
  $("modeLeague").onclick = () => setMode("league");
  $("modeTime").onclick = () => setMode("time");
  $("filterBtn").onclick = () => $("filters").classList.toggle("hidden");
  $("keyBtn").onclick = () => {
    const box = $("keyBox");
    const open = box.style.display === "flex";
    box.style.display = open ? "none" : "flex";
    $("keyInput").value = "";
    $("keyInput").placeholder = state.apiKey ? "Anahtar kayıtlı (değiştirmek için yapıştır)" : "API-Football anahtarını yapıştır";
  };
  $("keySave").onclick = async () => {
    const v = $("keyInput").value.trim();
    if (!v) return;
    state.apiKey = v;
    try { await chrome.storage.local.set({ apiKey: v }); } catch (e) { /* önemsiz */ }
    $("keyBox").style.display = "none";
    load();
  };
  $("keyClear").onclick = async () => {
    state.apiKey = "";
    try { await chrome.storage.local.remove("apiKey"); } catch (e) { /* önemsiz */ }
    $("keyBox").style.display = "none";
    load();
  };

  setMode(state.mode);
  buildFilters();
  load();
}

init();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
