/* LeakWatch demo app: one page, hash routes, data in browser storage + ThingSpeak for the real node. */
"use strict";

/* ================== Small helpers ================== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const load = (k, d) => { try { const v = localStorage.getItem("lw_" + k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem("lw_" + k, JSON.stringify(v)); } catch (e) { toast("Storage full - try a smaller photo"); } };
const HOUR = 3600e3, MIN = 60e3, DAY = 24 * HOUR;
const round = (x, d = 2) => (x == null || isNaN(x) ? "—" : Number(x).toFixed(d));
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("show"), 2600); }
function distM(a, b) {               // metres between two {lat,lng}
  const R = 6371e3, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* ================== Language (EN / ES) ================== */
let LANG = load("lang", "en");
const T = {
  tagline: ["Safe water for your community", "Agua segura para tu comunidad"],
  welcome: ["Welcome back", "Bienvenido de nuevo"],
  loginSub: ["Log in to see your community’s water updates.", "Inicia sesión para ver las noticias del agua de tu comunidad."],
  email: ["Email", "Correo electrónico"], password: ["Password", "Contraseña"], login: ["Log in", "Iniciar sesión"],
  forgot: ["Forgot password?", "¿Olvidaste tu contraseña?"], newRes: ["New resident?", "¿Nuevo residente?"], create: ["Create an account", "Crear una cuenta"],
  staffTitle: ["🔒 Utility staff", "🔒 Personal del acueducto"],
  staffText: ["Log in with your utility email (…@acueducto-caonillas.org). The email domain opens the operator dashboard.", "Entra con tu correo del acueducto (…@acueducto-caonillas.org). El dominio abre el panel del operador."],
  demoRes: ["Demo: resident", "Demo: residente"], demoOp: ["Demo: operator", "Demo: operador"],
  detOp: ["✓ Utility domain detected → operator dashboard", "✓ Dominio del acueducto → panel del operador"],
  detRes: ["Resident account → community app", "Cuenta de residente → app comunitaria"],
  brandText: ["Community water-pipe monitoring for Puerto Rico. Sensors flag unusual flow; residents report what they see; you decide what to do.", "Monitoreo comunitario de tuberías en Puerto Rico. Los sensores detectan flujos inusuales, los residentes reportan lo que ven y tú decides qué hacer."],
  back: ["← Back", "← Volver"], createTitle: ["Create your account", "Crea tu cuenta"],
  createSub: ["For residents of the pilot community. Takes 1 minute.", "Para residentes de la comunidad piloto. Toma 1 minuto."],
  fullName: ["Full name", "Nombre completo"], mobile: ["Mobile (for SMS notices)", "Celular (para avisos por SMS)"], community: ["Community", "Comunidad"],
  smsOk: ["Text me notices from the utility", "Envíenme avisos del acueducto por SMS"], createBtn: ["Create account", "Crear cuenta"],
  fillAll: ["Please fill in every field.", "Por favor completa todos los campos."], badEmail: ["Enter a valid email.", "Escribe un correo válido."],
  hello: ["Hola", "Hola"], account: ["Account", "Cuenta"], logout: ["Log out", "Cerrar sesión"],
  svc_normal: ["Water service: Normal", "Servicio de agua: Normal"], svc_maintenance: ["Water service: Maintenance", "Servicio de agua: Mantenimiento"], svc_outage: ["Water service: Disrupted", "Servicio de agua: Interrumpido"],
  updated: ["Updated", "Actualizado"], fromUtility: ["From your utility", "De tu acueducto"], noNotices: ["No notices right now.", "No hay avisos por ahora."],
  helpTitle: ["📞 Emergency or no internet?", "📞 ¿Emergencia o sin internet?"], helpText: ["Call or text the acueducto: 787-555-0100 (text LEAK + where)", "Llama o envía SMS al acueducto: 787-555-0100 (escribe FUGA + dónde)"],
  reportBtn: ["＋ Report a problem", "＋ Reportar un problema"], myReports: ["My reports", "Mis reportes"],
  tabHome: ["Home", "Inicio"], tabReport: ["Report", "Reportar"], tabMine: ["My reports", "Mis reportes"],
  repTitle: ["Report a problem", "Reportar un problema"], repSub: ["The utility reviews every report", "El acueducto revisa cada reporte"],
  q1: ["1. What’s happening?", "1. ¿Qué está pasando?"], q2: ["2. Where?", "2. ¿Dónde?"], q3: ["3. Photo (optional) & details", "3. Foto (opcional) y detalles"],
  t_leak: ["💧 Visible leak", "💧 Fuga visible"], t_nowater: ["🚫 No water", "🚫 Sin agua"], t_low: ["⬇ Low pressure", "⬇ Baja presión"], t_dirty: ["🟤 Dirty water", "🟤 Agua sucia"],
  dragPin: ["Drag the pin to the spot, or", "Mueve el pin al lugar, o"], useLoc: ["use my location", "usa mi ubicación"],
  placeHint: ["Place (e.g. Sector La Loma, near the tank)", "Lugar (ej. Sector La Loma, cerca del tanque)"],
  addPhoto: ["📷 Add photo", "📷 Añadir foto"], details: ["What do you see? Since when?", "¿Qué ves? ¿Desde cuándo?"],
  offline: ["📶 No data? Text LEAK + where to 787-555-0100", "📶 ¿Sin datos? Envía FUGA + dónde al 787-555-0100"], send: ["Send report", "Enviar reporte"],
  pickType: ["Choose what’s happening first.", "Primero elige qué está pasando."],
  mineSub: ["You’ll get an SMS when the utility decides", "Recibirás un SMS cuando el acueducto decida"],
  sentOk: ["Report sent! The utility will review it.", "¡Reporte enviado! El acueducto lo revisará."],
  st_received: ["Received", "Recibido"], st_reviewing: ["Reviewing", "En revisión"], st_decided: ["Decided", "Decidido"], st_resolved: ["Resolved", "Resuelto"],
  utility: ["Utility", "Acueducto"], noReports: ["No reports yet. Tap Report if you see a problem.", "Aún no hay reportes. Toca Reportar si ves un problema."],
  autoReply: ["Thanks — we received your report and will review it soon.", "Gracias — recibimos tu reporte y lo revisaremos pronto."],
  locFail: ["Couldn’t get your location — drag the pin instead.", "No se pudo obtener tu ubicación — mueve el pin."],
  /* operator */
  operator: ["Operator", "Operador"], dashboard: ["Dashboard", "Panel"], data: ["Data", "Datos"], settings: ["Settings", "Ajustes"],
  pilot: ["📍 Caonillas Arriba pilot · Utuado", "📍 Piloto Caonillas Arriba · Utuado"],
  needsReview: ["Needs review", "Por revisar"], nodesOnline: ["Nodes online", "Nodos en línea"], commFlow: ["Community flow · last hour", "Flujo comunitario · última hora"],
  nightFlow: ["Night flow (2–4 am)", "Flujo nocturno (2–4 am)"], nightHint: ["Leak indicator: should stay near zero", "Indicador de fuga: debe estar cerca de cero"],
  mapTitle: ["Puerto Rico · pilot community", "Puerto Rico · comunidad piloto"], live: ["Live", "En vivo"], updatedAgo: ["updated", "actualizado"],
  normal: ["Normal", "Normal"], lowBatt: ["Low battery", "Batería baja"], alert: ["Alert", "Alerta"], offlineS: ["Offline", "Sin conexión"],
  islandView: ["🏝 Island view", "🏝 Ver isla"], commView: ["🏘 Community", "🏘 Comunidad"],
  newN: ["new", "nuevos"], review: ["Review →", "Revisar →"], grouped: ["GROUPED · SENSOR + REPORT", "AGRUPADO · SENSOR + REPORTE"],
  sensorAlert: ["SENSOR ALERT", "ALERTA DE SENSOR"], resReport: ["RESIDENT REPORT", "REPORTE DE RESIDENTE"],
  recent: ["Recent decisions", "Decisiones recientes"], allClear: ["Nothing to review — all clear ✓", "Nada por revisar — todo bien ✓"],
  nodeData: ["Node data", "Datos del nodo"], dl: ["⬇ Download CSV", "⬇ Descargar CSV"],
  r24: ["Last 24 h", "Últimas 24 h"], r7: ["Last 7 days", "Últimos 7 días"], r30: ["Last 30 days", "Últimos 30 días"],
  flow: ["Flow", "Flujo"], battery: ["Battery", "Batería"], signal: ["Signal", "Señal"], lastRep: ["Last report", "Último reporte"],
  missed: ["missed", "perdidos"], noData: ["No data from this node yet.", "Aún no hay datos de este nodo."],
  collecting: ["estimate after a few hours of data", "estimación tras unas horas de datos"], leftRate: ["left at the current report rate", "restantes al ritmo actual de reportes"],
  redBars: ["Red bars: flow far above the usual for that hour, several readings in a row → flow-change alert.", "Barras rojas: flujo muy por encima de lo usual para esa hora, varias lecturas seguidas → alerta."],
  showing: ["showing", "mostrando"], of: ["of", "de"], rows: ["rows", "filas"],
  alertSettings: ["Alert settings", "Ajustes de alertas"],
  setSub: ["Set with the community and utility to avoid false or trivial alerts. Applies to all nodes — no reflashing.", "Defínelos con la comunidad y el acueducto para evitar alertas falsas. Aplica a todos los nodos sin reprogramarlos."],
  s_flow: ["Flow-change alert", "Alerta de cambio de flujo"], s_pct: ["Alert when hourly flow is above the usual for that hour by more than", "Alertar si el flujo horario supera lo usual para esa hora en más de"],
  s_consec: ["…for this many readings in a row", "…durante esta cantidad de lecturas seguidas"], s_consecH: ["One odd reading never alerts — avoids false alarms.", "Una lectura rara nunca alerta — evita falsas alarmas."],
  s_floor: ["Ignore flows below", "Ignorar flujos menores a"], s_floorH: ["Sensor noise floor.", "Umbral de ruido del sensor."],
  s_reports: ["Resident reports", "Reportes de residentes"], s_group: ["Group reports within", "Agrupar reportes dentro de"],
  s_groupH: ["Reports near an alerting node become one review item.", "Reportes cerca de un nodo en alerta se vuelven un solo caso."],
  s_notify: ["Notify reporters when you decide", "Notificar a quienes reportan al decidir"], s_auto: ["Auto-reply on receipt", "Respuesta automática al recibir"],
  s_devices: ["Devices", "Dispositivos"], s_interval: ["Report interval", "Intervalo de reporte"], s_intervalH: ["Shorter = faster alerts but shorter battery life.", "Más corto = alertas más rápidas pero menos batería."],
  s_lowV: ["Low-battery warning", "Aviso de batería baja"], s_offline: ["Offline after", "Sin conexión después de"],
  readingsU: ["readings", "lecturas"], missedU: ["missed reports", "reportes perdidos"], pctU: ["% above usual", "% sobre lo usual"],
  on: ["On", "Sí"], off: ["Off", "No"], reset: ["Reset", "Restablecer"], saveS: ["Save settings", "Guardar ajustes"], saved: ["Settings saved", "Ajustes guardados"],
  evidence: ["Evidence", "Evidencia"], yourDecision: ["Your decision", "Tu decisión"],
  d_dismiss: ["Dismiss", "Descartar"], d_dismissH: ["Not a real problem / trivial", "No es un problema real"],
  d_monitor: ["Monitor", "Vigilar"], d_monitorH: ["Re-check at the next reading", "Revisar en la próxima lectura"],
  d_crew: ["Send crew to inspect", "Enviar brigada"], d_crewH: ["Schedule a visit to the pipe", "Programar visita a la tubería"],
  d_resolved: ["Mark resolved", "Marcar resuelto"], d_resolvedH: ["Problem already fixed", "Problema ya resuelto"],
  visit: ["Visit", "Visita"], msgRes: ["Message to residents (SMS + app)", "Mensaje a residentes (SMS + app)"],
  confirm: ["Confirm & notify residents", "Confirmar y notificar"], willNotify: ["Will notify", "Se notificará a"],
  reporters: ["reporter(s)", "persona(s) que reportaron"], residentsOf: ["residents of Caonillas Arriba by SMS/app", "residentes de Caonillas Arriba por SMS/app"],
  openData: ["Open node data & CSV →", "Ver datos del nodo y CSV →"], decided: ["Decision saved — residents notified", "Decisión guardada — residentes notificados"],
  noPhoto: ["no photo", "sin foto"], from: ["from", "de"], nearest: ["from", "de"],
  possibleLeak: ["possible leak", "posible fuga"], usual: ["usual", "usual"],
  m_dismiss: ["Thanks for reporting. We checked and found no problem with the line.", "Gracias por reportar. Revisamos y no encontramos problemas en la línea."],
  m_monitor: ["Thanks for reporting. We are watching the sensor readings and will update you.", "Gracias por reportar. Estamos vigilando los sensores y te avisaremos."],
  m_crew: ["Crew will inspect the {place} line {visit}. Pressure may be low. Thanks for reporting!", "La brigada inspeccionará la línea de {place} {visit}. La presión puede bajar. ¡Gracias por reportar!"],
  m_resolved: ["Fixed — the {place} line is back to normal. Thanks for your reports!", "Arreglado — la línea de {place} está normal. ¡Gracias por sus reportes!"],
  inspTitle: ["🛠 Inspection", "🛠 Inspección"], repairTitle: ["✅ Repair completed", "✅ Reparación completada"],
  demo: ["demo", "demo"], realData: ["live", "en vivo"], ago: ["ago", "atrás"], justNow: ["just now", "ahora"],
  normalRange: ["Normal range", "Rango normal"], batteryLowOn: ["battery low", "batería baja"], allNodesOk: ["All batteries OK", "Baterías OK"],
  alertsPreview: ["⚡ With these values, the last 7 days would have raised {a} alert(s){list} instead of {s} single-reading spike(s).", "⚡ Con estos valores, los últimos 7 días habrían generado {a} alerta(s){list} en vez de {s} pico(s) de una sola lectura."],
  lastChanged: ["Last changed", "Último cambio"], groupedN: ["grouped", "agrupados"],
};
const t = (k, vars) => { let s = (T[k] || [k, k])[LANG === "es" ? 1 : 0]; if (vars) for (const v in vars) s = s.split("{" + v + "}").join(vars[v]); return s; };
function ago(ms) {
  if (ms == null) return "—";
  const m = Math.round((Date.now() - ms) / MIN);
  if (m < 1) return t("justNow");
  const s = m < 60 ? m + " min" : m < 2880 ? Math.round(m / 60) + " h" : Math.round(m / 1440) + (LANG === "es" ? " días" : " days");
  return LANG === "es" ? "hace " + s : s + " ago";
}
const fmtTime = (ms) => new Date(ms).toLocaleString(LANG === "es" ? "es-PR" : "en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const fmtISO = (ms) => { const d = new Date(ms), p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };

/* ================== Community layout (approximate, illustrative) ================== */
const CENTER = { lat: 18.2575, lng: -66.6895 };          // pilot community near Utuado, PR
const TANK = { lat: 18.2597, lng: -66.6934 };
const NODES = [
  { id: "N-01", name: "Tank outlet", lat: 18.2594, lng: -66.6921, real: true },
  { id: "N-02", name: "La Loma",     lat: 18.2603, lng: -66.6858 },
  { id: "N-03", name: "Escuela",     lat: 18.2546, lng: -66.6903 },
  { id: "N-04", name: "El Río",      lat: 18.2558, lng: -66.6861 },
];
const PIPES = [   // simple main line + branches
  [[TANK.lat, TANK.lng], [18.2594, -66.6921], [18.2597, -66.6900], [18.2600, -66.6876], [18.2603, -66.6858]],
  [[18.2597, -66.6900], [18.2572, -66.6902], [18.2546, -66.6903], [18.2540, -66.6930]],
  [[18.2600, -66.6876], [18.2580, -66.6866], [18.2558, -66.6861]],
];
const nodeById = (id) => NODES.find((n) => n.id === id);

const DEFAULT_SETTINGS = { pct: 150, consec: 2, floor: 0.5, groupM: 200, notify: "sms+app", autoreply: true, interval: 60, lowV: 6.5, offlineN: 3, changedBy: "", changedAt: 0 };
const getSettings = () => ({ ...DEFAULT_SETTINGS, ...load("settings", {}) });

/* ================== Demo seed (first run only) ================== */
function seed() {
  if (load("seeded", false)) return;
  const now = Date.now();
  save("users", {
    "maria.rivera@gmail.com": { name: "María Rivera", email: "maria.rivera@gmail.com", phone: "+1 787 555 0142", community: "Caonillas Arriba · Utuado", sms: true },
  });
  save("reports", [
    { id: "r1", type: "low", lat: 18.2549, lng: -66.6898, place: "Sector Escuela", text: "Very low pressure in the morning, the tank on the roof doesn’t fill.",
      photo: "", by: "José M.", email: "jose.m@gmail.com", at: now - 3 * HOUR, status: "received", reply: "" },
    { id: "r0", type: "low", lat: 18.2548, lng: -66.6905, place: "Escuela", text: "Low pressure since Sunday.", photo: "", by: "María R.", email: "maria.rivera@gmail.com",
      at: now - 15 * DAY, status: "resolved", reply: "Fixed — valve adjusted." },
  ]);
  save("notices", [
    { id: "n0", kind: "resolved", title: { en: "✅ Repair completed · Escuela line", es: "✅ Reparación completada · línea Escuela" },
      text: { en: "Thanks for your reports!", es: "¡Gracias por sus reportes!" }, at: now - 13 * DAY },
  ]);
  save("status", { level: "normal", text: "", at: now - 10 * MIN });
  save("decisions", [
    { at: now - 13 * DAY, text: "Escuela valve adjusted → residents notified" },
    { at: now - 15 * DAY, text: "“Dirty water” report dismissed (hydrant flushing)" },
  ]);
  save("handled", []);
  save("seeded", true);
}

/* ================== Simulated nodes N-02..N-04 (hourly) ================== */
function rng(seedN) { let a = seedN >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
function usage(h) {                       // typical household use by hour (L/min through a branch)
  const morning = Math.exp(-((h - 7) ** 2) / 3), evening = Math.exp(-((h - 19) ** 2) / 4), midday = Math.exp(-((h - 13) ** 2) / 6);
  return 0.4 + 5.5 * morning + 4.5 * evening + 2.2 * midday;
}
let SIM = null;
function buildSim() {
  const end = Math.floor(Date.now() / HOUR) * HOUR, start = end - 30 * DAY;
  const cfg = { "N-02": { scale: 1.0, v0: 8.25, rssi: -71, snr: 9.5, seed: 2 }, "N-03": { scale: 0.8, v0: 8.5, rssi: -86, snr: 4.5, seed: 3 }, "N-04": { scale: 0.6, v0: 6.85, rssi: -94, snr: 1.5, seed: 4 } };
  const out = {};
  for (const id in cfg) {
    const c = cfg[id], R = rng(c.seed), rows = [];
    let total = 1000 + c.seed * 137;
    // leak at N-02 starting the most recent night at 02:00 local
    const lastNight = new Date(end); lastNight.setHours(2, 0, 0, 0); if (lastNight.getTime() > end) lastNight.setDate(lastNight.getDate() - 1);
    for (let ts = start; ts <= end; ts += HOUR) {
      const h = new Date(ts).getHours();
      let flow = usage(h) * c.scale * (0.85 + 0.3 * R());
      if (h >= 0 && h <= 4) flow = (0.3 + 0.2 * R()) * c.scale + 0.1;
      if (id !== "N-02" && R() < 0.012) flow *= 3.2;                       // single noisy spikes
      if (id === "N-02" && ts >= lastNight.getTime() && ts < lastNight.getTime() + 3 * HOUR) flow = 1.8 + 0.15 * R();
      total += flow * 60;
      const age = (ts - start) / DAY;
      rows.push({ t: ts, flow: +flow.toFixed(2), total: +total.toFixed(1), vbat: +(c.v0 - age * 0.012 + (R() - 0.5) * 0.02).toFixed(2),
                  rssi: Math.round(c.rssi + (R() - 0.5) * 4), snr: +(c.snr + (R() - 0.5) * 2).toFixed(1), lost: 0, demo: true });
    }
    out[id] = rows;
  }
  SIM = out;
}

/* ================== Real node from ThingSpeak ================== */
let REAL = { rows: [], fetchedAt: 0, error: "" };
async function fetchReal() {
  const key = CONFIG.readKey ? "&api_key=" + encodeURIComponent(CONFIG.readKey) : "";
  try {
    const r = await fetch(`https://api.thingspeak.com/channels/${CONFIG.channelId}/feeds.json?results=8000${key}`);
    if (!r.ok) throw new Error("HTTP " + r.status + (r.status === 400 ? " (private channel: add the read key)" : ""));
    const j = await r.json();
    REAL.rows = (j.feeds || []).map((f) => ({
      t: Date.parse(f.created_at), flow: +f.field1 || 0, total: +f.field2 || 0, vbat: f.field3 == null ? null : +f.field3,
      rssi: f.field4 == null ? null : +f.field4, snr: f.field5 == null ? null : +f.field5, lost: +f.field6 || 0,
    })).filter((x) => !isNaN(x.t));
    REAL.error = "";
  } catch (e) { REAL.error = String(e.message || e); }
  REAL.fetchedAt = Date.now();
}
const rowsOf = (id) => (id === CONFIG.realNode ? REAL.rows : SIM[id] || []);

/* ================== Analysis ================== */
function hourly(rows) {                     // average readings into hourly buckets
  const m = new Map();
  for (const r of rows) { const k = Math.floor(r.t / HOUR) * HOUR; const b = m.get(k) || { t: k, sum: 0, n: 0 }; b.sum += r.flow; b.n++; m.set(k, b); }
  return [...m.values()].sort((a, b) => a.t - b.t).map((b) => ({ t: b.t, flow: b.sum / b.n }));
}
function detect(id, s = getSettings()) {    // flow-change alerts: hours far above the usual for that hour, N in a row
  const hrs = hourly(rowsOf(id));
  const byHour = new Map();
  const flags = new Set(), alerts = []; let spikes = 0, run = [];
  for (const r of hrs) {
    const h = new Date(r.t).getHours();
    const past = (byHour.get(h) || []).filter((p) => r.t - p.t <= 7 * DAY);
    let high = false;
    if (past.length >= 2 && r.flow >= s.floor) {
      const usual = past.map((p) => p.flow).sort((a, b) => a - b)[Math.floor(past.length / 2)];
      high = r.flow > Math.max(usual, s.floor) * (1 + s.pct / 100);
      r.usual = usual;
    }
    (byHour.get(h) || byHour.set(h, []).get(h)).push(r);
    if (high) run.push(r);
    else { if (run.length >= s.consec) finish(run); else if (run.length) spikes += run.length; run = []; }
  }
  if (run.length >= s.consec) finish(run); else spikes += run.length;
  function finish(rr) {
    rr.forEach((x) => flags.add(x.t));
    const first = rr[0], peak = Math.max(...rr.map((x) => x.flow));
    alerts.push({ id: `a:${id}:${rr[s.consec - 1].t}`, node: id, t: rr[s.consec - 1].t, start: first.t, n: rr.length, usual: first.usual, peak,
                  pct: Math.round((peak / Math.max(first.usual, s.floor) - 1) * 100) });
  }
  return { hrs, flags, alerts, spikes };
}
function expectedGap(id) {
  const s = getSettings();
  if (id !== CONFIG.realNode) return s.interval * MIN;
  const r = REAL.rows; if (r.length < 3) return s.interval * MIN;
  const gaps = r.slice(1).map((x, i) => x.t - r[i].t).sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)] || s.interval * MIN;
}
function batteryLife(rows) {               // linear fit of voltage vs time over the last 3 days of data
  const pts = rows.filter((r) => r.vbat != null && r.vbat > 0 && r.t > Date.now() - 3 * DAY);
  if (pts.length < 6 || pts[pts.length - 1].t - pts[0].t < 3 * HOUR) return null;
  const x0 = pts[0].t; let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const p of pts) { const x = (p.t - x0) / HOUR; n++; sx += x; sy += p.vbat; sxx += x * x; sxy += x * p.vbat; }
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);       // V per hour
  if (!(slope < 0)) return null;
  const v = pts[pts.length - 1].vbat;
  return Math.max(0, (v - CONFIG.vEmpty) / -slope / 24);
}
function nodeState(id) {
  const s = getSettings(), rows = rowsOf(id), last = rows[rows.length - 1];
  const handled = new Set(load("handled", []));
  const recentAlert = detect(id, s).alerts.find((a) => a.t > Date.now() - 2 * DAY && !handled.has(a.id));
  let status = "green";
  if (!last || Date.now() - last.t > s.offlineN * expectedGap(id)) status = "gray";
  else if (recentAlert) status = "red";
  else if (last.vbat != null && last.vbat < s.lowV) status = "amber";
  return { status, last, alert: recentAlert };
}

/* ================== Review queue (sensor alerts + resident reports, grouped by distance) ================== */
function reviewItems() {
  const s = getSettings(), handled = new Set(load("handled", []));
  const open = load("reports", []).filter((r) => r.status === "received" || r.status === "reviewing");
  const items = [], used = new Set();
  for (const n of NODES) {
    for (const a of detect(n.id, s).alerts) {
      if (a.t < Date.now() - 2 * DAY || handled.has(a.id)) continue;
      const near = open.filter((r) => !used.has(r.id) && distM(r, n) <= s.groupM);
      near.forEach((r) => used.add(r.id));
      items.push({ id: a.id, kind: near.length ? "grouped" : "sensor", alert: a, node: n, reports: near, at: Math.max(a.t, ...near.map((r) => r.at)) });
    }
  }
  for (const r of open) {
    if (used.has(r.id)) continue;
    const near = open.filter((o) => o !== r && !used.has(o.id) && distM(o, r) <= s.groupM);
    [r, ...near].forEach((o) => used.add(o.id));
    items.push({ id: "r:" + r.id, kind: "report", reports: [r, ...near], at: Math.max(r.at, ...near.map((o) => o.at)) });
  }
  return items.sort((a, b) => b.at - a.at);
}
function nearestNode(p) { let best = null; for (const n of NODES) { const d = distM(p, n); if (!best || d < best.d) best = { n, d }; } return best; }
const typeLabel = (k) => t("t_" + k);

/* ================== Router ================== */
let cleanup = [];                          // maps/charts/timers to dispose when the page changes
const session = () => load("session", null);
const isOperatorEmail = (e) => CONFIG.operatorDomains.some((d) => e.toLowerCase().trim().endsWith("@" + d));
const ROUTES = {
  boot: Boot, login: Login, signup: Signup,
  home: Home, report: Report, mine: Mine,
  dash: Dash, data: Data, settings: Settings, review: Review,
};
const OPERATOR_PAGES = new Set(["dash", "data", "settings", "review"]), RESIDENT_PAGES = new Set(["home", "report", "mine"]);
function go(path) { if (location.hash === "#/" + path) render(); else location.hash = "#/" + path; }
function render() {
  cleanup.forEach((f) => { try { f(); } catch {} }); cleanup = [];
  const [page, arg] = location.hash.replace(/^#\/?/, "").split("/");
  const s = session();
  let p = page || "boot";
  if (!ROUTES[p]) p = "boot";
  if (OPERATOR_PAGES.has(p) && s?.role !== "operator") p = s ? "home" : "login";
  if (RESIDENT_PAGES.has(p) && !s) p = "login";
  document.documentElement.lang = LANG;
  ROUTES[p](decodeURIComponent(arg || ""));
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", render);
const app = () => $("#app");
function setLang(l) { LANG = l; save("lang", l); render(); }
function langBtn(cls = "lang") { return `<button class="pill ${cls}" data-lang>${LANG === "en" ? "<b>EN</b> <span>| ES</span>" : "<b>ES</b> <span>| EN</span>"}</button>`; }
function wireCommon(root = app()) {
  $$("[data-lang]", root).forEach((b) => (b.onclick = () => setLang(LANG === "en" ? "es" : "en")));
  $$("[data-logout]", root).forEach((b) => (b.onclick = () => { localStorage.removeItem("lw_session"); go("login"); }));
}
const LOGO_SVG = `<svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5c3.6 4.4 6.5 8 6.5 11.4A6.5 6.5 0 0 1 5.5 13.9C5.5 10.5 8.4 6.9 12 2.5z" fill="#fff"/><path d="M8.6 14.6c.3 1.7 1.6 2.9 3.3 3.1" stroke="#1d6fdc" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const logo = (px) => `<span class="logo" style="width:${px}px;height:${px}px">${LOGO_SVG}</span>`;
const ICON = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>`,
  list: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`,
};

/* ================== Boot / Log in / Sign up ================== */
function Boot() {
  app().innerHTML = `<div class="boot"><div><span class="logo">${LOGO_SVG}</span><h1>LeakWatch</h1><p>${t("tagline")}</p><div class="dots"><span></span><span></span><span></span></div></div></div>`;
  const h = setTimeout(() => { const s = session(); go(!s ? "login" : s.role === "operator" ? "dash" : "home"); }, 1500);
  cleanup.push(() => clearTimeout(h));
}
function authShell(inner) {
  return `<div class="auth">
    <div class="brand">${logo(88)}<h2>LeakWatch</h2><p>${t("brandText")}</p>
      <div style="flex:1"></div><div class="small" style="opacity:.8">ECEG 301 · Team 2 · Bucknell University</div>
      <svg class="waves" viewBox="0 0 600 120" preserveAspectRatio="none" height="120"><path d="M0 60 Q75 20 150 60 T300 60 T450 60 T600 60 V120 H0z" fill="#fff"/></svg></div>
    <div class="form">${inner}</div></div>`;
}
function Login() {
  app().innerHTML = authShell(`
    <div class="row"><div class="grow"></div>${langBtn("light-lang")}</div>
    <div class="row" style="margin-top:8px">${logo(44)}<b style="font-size:24px;color:var(--navy)">LeakWatch</b></div>
    <h1>${t("welcome")}</h1><p class="muted" style="margin:0 0 18px">${t("loginSub")}</p>
    <form id="f">
      <label class="field"><span>${t("email")}</span><input class="input" id="em" type="email" autocomplete="email" placeholder="maria.rivera@gmail.com" required></label>
      <div id="det" class="detect hide"></div>
      <label class="field"><span>${t("password")}</span><input class="input" id="pw" type="password" autocomplete="current-password" placeholder="••••••••" required></label>
      <button class="btn block">${t("login")}</button>
    </form>
    <p class="small" style="text-align:center;margin:14px 0 6px"><a href="#" id="forgot">${t("forgot")}</a></p>
    <p class="small" style="text-align:center;margin:0">${t("newRes")} <a href="#/signup"><b>${t("create")}</b></a></p>
    <div class="staff"><b>${t("staffTitle")}</b><p style="margin:6px 0 12px" class="muted">${t("staffText")}</p>
      <div class="row"><button class="btn sm light" id="dr">${t("demoRes")}</button><button class="btn sm" id="do">${t("demoOp")}</button></div></div>`);
  wireCommon();
  const em = $("#em"), det = $("#det");
  em.oninput = () => {
    const v = em.value.trim();
    if (!v.includes("@") || v.endsWith("@")) return det.classList.add("hide");
    det.classList.remove("hide");
    const op = isOperatorEmail(v); det.className = "detect" + (op ? "" : " res"); det.textContent = op ? t("detOp") : t("detRes");
  };
  $("#forgot").onclick = (e) => { e.preventDefault(); toast(LANG === "es" ? "Demo: pide una nueva contraseña al acueducto." : "Demo: ask the utility for a new password."); };
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    const email = em.value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast(t("badEmail"));
    const users = load("users", {}), u = users[email];
    if (isOperatorEmail(email)) {
      const nm = email.split("@")[0].split(/[._]/).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
      save("session", { email, name: nm, role: "operator" }); return go("dash");
    }
    save("session", { email, name: u?.name || email.split("@")[0], role: "resident" }); go("home");
  };
  $("#dr").onclick = () => { save("session", { email: "maria.rivera@gmail.com", name: "María Rivera", role: "resident" }); go("home"); };
  $("#do").onclick = () => { save("session", { email: "ana.torres@acueducto-caonillas.org", name: "Ana Torres", role: "operator" }); go("dash"); };
}
function Signup() {
  app().innerHTML = authShell(`
    <div class="row"><a href="#/login" class="back">${t("back")}</a><div class="grow"></div>${langBtn("light-lang")}</div>
    <h1>${t("createTitle")}</h1><p class="muted" style="margin:0 0 18px">${t("createSub")}</p>
    <form id="f">
      <label class="field"><span>${t("fullName")}</span><input class="input" id="nm" autocomplete="name" placeholder="María Rivera"></label>
      <label class="field"><span>${t("email")}</span><input class="input" id="em" type="email" autocomplete="email" placeholder="maria.rivera@gmail.com"></label>
      <label class="field"><span>${t("mobile")}</span><input class="input" id="ph" type="tel" autocomplete="tel" placeholder="+1 787 555 0142"></label>
      <label class="field"><span>${t("community")}</span><select class="input" id="cm"><option>Caonillas Arriba · Utuado</option><option>Caonillas Abajo · Utuado</option><option>Salto Arriba · Utuado</option></select></label>
      <label class="field"><span>${t("password")}</span><input class="input" id="pw" type="password" autocomplete="new-password" placeholder="••••••••"></label>
      <label class="check"><input type="checkbox" id="sms" checked> ${t("smsOk")}</label>
      <button class="btn block">${t("createBtn")}</button>
    </form>`);
  wireCommon();
  $("#f").onsubmit = (e) => {
    e.preventDefault();
    const u = { name: $("#nm").value.trim(), email: $("#em").value.trim().toLowerCase(), phone: $("#ph").value.trim(), community: $("#cm").value, sms: $("#sms").checked };
    if (!u.name || !u.email || !u.phone || !$("#pw").value) return toast(t("fillAll"));
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(u.email)) return toast(t("badEmail"));
    const users = load("users", {}); users[u.email] = u; save("users", users);
    save("session", { email: u.email, name: u.name, role: isOperatorEmail(u.email) ? "operator" : "resident", community: u.community });
    go(isOperatorEmail(u.email) ? "dash" : "home");
  };
}

/* ================== Resident pages (phone) ================== */
function residentShell(title, sub, body, tab, backTo) {
  return `<div class="phone">
    <div class="rhead"><div class="top">${backTo ? `<a href="#/${backTo}" style="color:#fff;font-size:22px;line-height:1">←</a>` : ""}${logo(28)}<b>LeakWatch</b><div class="grow"></div>${langBtn()}<button class="iconbtn" data-logout title="${t("logout")}">👤 ${t("logout")}</button></div>
      <h1>${title}</h1><div class="sub">${sub}</div></div>
    <div class="rbody">${body}</div>
    <nav class="tabbar">
      <a href="#/home" class="${tab === "home" ? "on" : ""}">${ICON.home}${t("tabHome")}</a>
      <a href="#/report" class="${tab === "report" ? "on" : ""}">${ICON.plus}${t("tabReport")}</a>
      <a href="#/mine" class="${tab === "mine" ? "on" : ""}">${ICON.list}${t("tabMine")}</a>
    </nav></div>`;
}
const myReports = () => load("reports", []).filter((r) => r.email === session()?.email).sort((a, b) => b.at - a.at);
function Home() {
  const s = session(), st = load("status", { level: "normal", text: "", at: Date.now() }), users = load("users", {});
  const community = users[s.email]?.community || "Caonillas Arriba · Utuado";
  const notices = load("notices", []).sort((a, b) => b.at - a.at).slice(0, 5);
  const first = (s.name || "").split(" ")[0];
  const body = `
    <div class="status-card ${st.level}"><h2><span class="big-dot"></span>${t("svc_" + st.level)}</h2>
      <div class="small" style="margin-top:6px">${st.text ? esc(st.text[LANG] || st.text.en || st.text) + " · " : ""}${t("updated")} ${ago(st.at)}.</div></div>
    <div class="sect">${t("fromUtility")}</div>
    ${notices.length ? notices.map((n) => `<div class="notice ${n.kind}"><b>${esc(n.title[LANG] || n.title.en)}</b><span class="small">${esc(n.text[LANG] || n.text.en)}</span>
      <div class="tiny muted" style="margin-top:4px">${fmtTime(n.at)}</div></div>`).join("") : `<div class="notice muted small">${t("noNotices")}</div>`}
    <div class="notice"><b>${t("helpTitle")}</b><span class="small">${t("helpText")}</span></div>
    <a class="btn block" href="#/report">${t("reportBtn")}</a>
    <a class="btn block ghost" href="#/mine">${t("myReports")} (${myReports().length})</a>`;
  app().innerHTML = residentShell(`${t("hello")}, ${esc(first)}`, esc(community), body, "home");
  wireCommon();
}
function Report() {
  const types = ["leak", "nowater", "low", "dirty"];
  const body = `
    <div class="card"><b>${t("q1")}</b><div class="types">${types.map((k) => `<button type="button" data-t="${k}">${typeLabel(k)}</button>`).join("")}</div></div>
    <div class="card"><b>${t("q2")}</b><div id="mm" class="minimap"></div>
      <div class="small muted" style="margin-top:8px">📍 ${t("dragPin")} <a href="#" id="loc"><b>${t("useLoc")}</b></a></div>
      <input class="input" id="place" style="margin-top:8px" placeholder="${t("placeHint")}"></div>
    <div class="card"><b>${t("q3")}</b>
      <label class="photo-drop" id="pd"><input type="file" accept="image/*" capture="environment" id="ph" hidden><span id="pdl">${t("addPhoto")}</span></label>
      <textarea class="input" id="tx" style="margin-top:10px" placeholder="${t("details")}"></textarea></div>
    <div class="tip">${t("offline")}</div>
    <button class="btn block" id="send">${t("send")}</button>`;
  app().innerHTML = residentShell(t("repTitle"), t("repSub"), body, "report", "home");
  wireCommon();
  let type = "", photo = "", pos = { lat: 18.2588, lng: -66.6880 };
  $$("[data-t]").forEach((b) => (b.onclick = () => { type = b.dataset.t; $$("[data-t]").forEach((x) => x.classList.toggle("on", x === b)); }));
  const map = baseMap($("#mm"), { center: pos, zoom: 16, controls: false });
  drawNetwork(map, { labels: false });
  const pin = L.marker([pos.lat, pos.lng], { draggable: true, icon: L.divIcon({ className: "", html: `<div class="pin"></div>`, iconSize: [26, 26], iconAnchor: [13, 30] }) }).addTo(map);
  pin.on("dragend", () => { const p = pin.getLatLng(); pos = { lat: p.lat, lng: p.lng }; });
  map.on("click", (e) => { pin.setLatLng(e.latlng); pos = { lat: e.latlng.lat, lng: e.latlng.lng }; });
  $("#loc").onclick = (e) => {
    e.preventDefault();
    if (!navigator.geolocation) return toast(t("locFail"));
    navigator.geolocation.getCurrentPosition((g) => { pos = { lat: g.coords.latitude, lng: g.coords.longitude }; pin.setLatLng([pos.lat, pos.lng]); map.setView([pos.lat, pos.lng], 17); },
      () => toast(t("locFail")), { enableHighAccuracy: true, timeout: 8000 });
  };
  $("#ph").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    photo = await shrinkImage(f, 900);
    $("#pdl").innerHTML = `<img src="${photo}" alt="">`;
  };
  $("#send").onclick = () => {
    if (!type) return toast(t("pickType"));
    const s = session(), st = getSettings(), reports = load("reports", []);
    const nn = nearestNode(pos);
    const place = $("#place").value.trim() || (LANG === "es" ? "Cerca de " : "Near ") + nn.n.name;
    reports.push({ id: "r" + Date.now(), type, lat: pos.lat, lng: pos.lng, place, text: $("#tx").value.trim(), photo,
      by: shortName(s.name), email: s.email, at: Date.now(), status: "received", reply: st.autoreply ? t("autoReply") : "" });
    save("reports", reports); save("justSent", true); go("mine");
  };
}
const shortName = (n) => { const p = (n || "").trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || "Resident"; };
function shrinkImage(file, max) {
  return new Promise((res) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = img.width * k; c.height = img.height * k; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", 0.7)); };
    img.onerror = () => res(""); img.src = url;
  });
}
function Mine() {
  const list = myReports(), sent = load("justSent", false); save("justSent", false);
  const order = ["received", "reviewing", "decided", "resolved"];
  const body = `${sent ? `<div class="banner">✓ ${t("sentOk")}</div>` : ""}
    ${list.length ? list.map((r) => { const k = order.indexOf(r.status); return `<div class="rep">
      <div class="head"><span>${typeLabel(r.type)} · ${esc(r.place)}</span><small>${fmtTime(r.at)}</small></div>
      <div class="steps">${order.map((o, i) => `<div class="${i <= k ? "done" : ""}">${t("st_" + o)}</div>`).join("")}</div>
      ${r.reply ? `<div class="reply"><b>${t("utility")}:</b> “${esc(r.reply)}”</div>` : ""}</div>`; }).join("") : `<div class="empty">${t("noReports")}</div>`}`;
  app().innerHTML = residentShell(t("myReports"), t("mineSub"), body, "mine", "home");
  wireCommon();
}

/* ================== Maps ================== */
function baseMap(el, { center = CENTER, zoom = 16, controls = true } = {}) {
  const streets = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" });
  const sat = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "Imagery © Esri" });
  const map = L.map(el, { zoomControl: controls, attributionControl: true, scrollWheelZoom: controls }).setView([center.lat, center.lng], zoom);
  streets.addTo(map);
  if (controls) L.control.layers({ [LANG === "es" ? "Calles" : "Streets"]: streets, [LANG === "es" ? "Satélite" : "Satellite"]: sat }, null, { position: "topright" }).addTo(map);
  setTimeout(() => map.invalidateSize(), 60);
  cleanup.push(() => map.remove());
  return map;
}
function drawNetwork(map, { labels = true } = {}) {
  PIPES.forEach((p) => { L.polyline(p, { color: "#0f2b4c", weight: 7, opacity: 0.18 }).addTo(map); L.polyline(p, { color: "#1d6fdc", weight: 3.5, opacity: 0.85 }).addTo(map); });
  L.marker([TANK.lat, TANK.lng], { icon: L.divIcon({ className: "", html: `<div class="tankm"></div>`, iconSize: [26, 22], iconAnchor: [13, 11] }) })
    .addTo(map).bindTooltip(LANG === "es" ? "Tanque" : "Tank", { permanent: labels, direction: "bottom", className: "nlabel", offset: [0, 10] });
}
function nodeIcon(status) { return L.divIcon({ className: "", html: `<div class="nm ${status}"><i></i></div>`, iconSize: [22, 22], iconAnchor: [11, 11] }); }
function nodePopup(n) {
  const st = nodeState(n.id), l = st.last;
  const label = { green: t("normal"), amber: t("lowBatt"), red: t("alert"), gray: t("offlineS") }[st.status];
  return `<b>${n.id} · ${esc(n.name)}</b> ${n.real ? `<span class="real-tag">${t("realData")}</span>` : `<span class="demo-tag">${t("demo")}</span>`}<br>
    <span class="dot ${st.status}"></span> ${label}${st.alert ? ` · +${st.alert.pct}% ${t("flow").toLowerCase()}` : ""}<br>
    ${l ? `${t("flow")}: <b>${round(l.flow)}</b> L/min · ${t("battery")}: <b>${round(l.vbat)}</b> V<br>RSSI ${l.rssi ?? "—"} dBm · ${ago(l.t)}` : t("noData")}<br>
    <a href="#/data/${n.id}">${t("openData")}</a>`;
}

/* ================== Operator shell ================== */
function opShell(tab, body) {
  const s = session();
  return `<div class="op"><header class="nav">
      <div class="brandrow">${logo(30)}LeakWatch <span class="pill">${t("operator")}</span></div>
      <nav class="links"><a href="#/dash" class="${tab === "dash" ? "on" : ""}">${t("dashboard")}</a><a href="#/data" class="${tab === "data" ? "on" : ""}">${t("data")}</a><a href="#/settings" class="${tab === "settings" ? "on" : ""}">${t("settings")}</a></nav>
      <div class="right"><span class="pill outline">${t("pilot")}</span>${langBtn("light-lang")}<button class="btn sm light" data-logout title="${esc(s.email)}">${t("logout")}</button></div>
    </header><main class="wrap">${body}</main></div>`;
}
function liveBadge() {
  const ok = !REAL.error && REAL.fetchedAt;
  return `<span class="live ${ok ? "" : "stale"}" id="live" title="${esc(REAL.error)}"><span class="dot ${ok ? "green" : "gray"}"></span>${ok ? t("live") : "ThingSpeak ✕"} · ${t("updatedAgo")} ${ago(REAL.fetchedAt)}</span>`;
}
function startPolling(onData) {
  const h = setInterval(async () => { await fetchReal(); onData(); }, CONFIG.pollSeconds * 1000);
  cleanup.push(() => clearInterval(h));
}

/* ================== Dashboard ================== */
function Dash() {
  app().innerHTML = opShell("dash", `
    <section class="kpis" id="kpis"></section>
    <section class="main2">
      <div class="card"><div class="maphead"><h3>${t("mapTitle")}</h3><span id="livewrap">${liveBadge()}</span>
        <div class="legend"><span><i class="dot green"></i>${t("normal")}</span><span><i class="dot amber"></i>${t("lowBatt")}</span><span><i class="dot red"></i>${t("alert")}</span><span><i class="dot gray"></i>${t("offlineS")}</span></div></div>
        <div id="map" class="bigmap"></div></div>
      <div class="card" id="queue"></div>
    </section>`);
  wireCommon();
  const map = baseMap($("#map"), { zoom: 16 });
  drawNetwork(map);
  const markers = {};
  NODES.forEach((n) => {
    markers[n.id] = L.marker([n.lat, n.lng], { icon: nodeIcon(nodeState(n.id).status) }).addTo(map)
      .bindTooltip(`${n.id} ${n.name}`, { permanent: true, direction: "right", className: "nlabel", offset: [12, 0] }).bindPopup(() => nodePopup(n));
  });
  const reportLayer = L.layerGroup().addTo(map);
  const pr = L.marker([CENTER.lat, CENTER.lng], { icon: L.divIcon({ className: "", html: `<div class="pilotm"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] }) })
    .bindTooltip("Utuado · Caonillas Arriba (pilot)", { permanent: true, direction: "right", className: "nlabel", offset: [12, 0] });
  // island / community toggle
  const Btn = L.Control.extend({ onAdd() { const b = L.DomUtil.create("button", "mapbtn"); b.textContent = t("islandView"); L.DomEvent.disableClickPropagation(b);
    b.onclick = () => { const island = map.getZoom() > 12; if (island) { map.flyTo([18.22, -66.45], 9); pr.addTo(map); b.textContent = t("commView"); } else { map.flyTo([CENTER.lat, CENTER.lng], 16); pr.remove(); b.textContent = t("islandView"); } }; return b; } });
  new Btn({ position: "bottomleft" }).addTo(map);
  pr.on("click", () => { map.flyTo([CENTER.lat, CENTER.lng], 16); pr.remove(); });

  function update() {
    const s = getSettings(), items = reviewItems();
    const states = NODES.map((n) => ({ n, ...nodeState(n.id) }));
    const online = states.filter((x) => x.status !== "gray");
    const low = states.filter((x) => x.last && x.last.vbat != null && x.last.vbat < s.lowV);
    // community flow last hour = sum of each node's latest hour average
    let flowSum = 0, night = 0, nightN = 0;
    for (const n of NODES) {
      const hrs = hourly(rowsOf(n.id)), lastH = hrs[hrs.length - 1];
      if (lastH && Date.now() - lastH.t < 2 * HOUR) flowSum += lastH.flow;
      hrs.filter((h) => h.t > Date.now() - DAY && [2, 3].includes(new Date(h.t).getHours())).forEach((h) => { night += h.flow; nightN++; });
    }
    const nightAvg = nightN ? night / nightN : 0;
    $("#kpis").innerHTML = `
      <div class="card kpi"><div class="lbl"><span class="dot ${items.length ? "red" : "green"}"></span>${t("needsReview")}</div><div class="val ${items.length ? "red" : "green"}">${items.length}</div>
        <div class="small muted">${items.filter((i) => i.kind === "grouped").length} ${t("groupedN")} · ${items.filter((i) => i.kind === "sensor").length} sensor · ${items.filter((i) => i.kind === "report").length} ${LANG === "es" ? "reportes" : "reports"}</div></div>
      <div class="card kpi"><div class="lbl"><span class="dot ${online.length === NODES.length ? "green" : "amber"}"></span>${t("nodesOnline")}</div><div class="val ${online.length === NODES.length ? "green" : "amber"}">${online.length} / ${NODES.length}</div>
        <div class="small muted">${low.length ? low.map((x) => `${x.n.id} ${t("batteryLowOn")} (${round(x.last.vbat, 1)} V)`).join(" · ") : t("allNodesOk")}</div></div>
      <div class="card kpi"><div class="lbl"><span class="dot blue"></span>${t("commFlow")}</div><div class="val blue">${round(flowSum, 1)} L/min</div>
        <div class="small muted">${t("normalRange")} 3–20 L/min</div></div>
      <div class="card kpi"><div class="lbl"><span class="dot ${nightAvg > 1.5 ? "red" : "green"}"></span>${t("nightFlow")}</div><div class="val ${nightAvg > 1.5 ? "red" : "green"}">${round(nightAvg, 2)} L/min</div>
        <div class="small muted">${t("nightHint")}</div></div>`;
    NODES.forEach((n) => markers[n.id].setIcon(nodeIcon(nodeState(n.id).status)));
    reportLayer.clearLayers();
    load("reports", []).filter((r) => r.status === "received" || r.status === "reviewing").forEach((r) =>
      L.marker([r.lat, r.lng], { icon: L.divIcon({ className: "", html: `<div class="rm">💬</div>`, iconSize: [20, 20], iconAnchor: [10, 10] }) })
        .bindPopup(`<b>${typeLabel(r.type)}</b><br>${esc(r.place)}<br>${esc(r.by)} · ${ago(r.at)}<br><a href="#/review/${encodeURIComponent(itemIdForReport(r.id))}">${t("review")}</a>`).addTo(reportLayer));
    $("#livewrap").innerHTML = liveBadge();
    const decs = load("decisions", []).sort((a, b) => b.at - a.at).slice(0, 5);
    $("#queue").innerHTML = `<div class="row"><h3>${t("needsReview")}</h3><div class="grow"></div>${items.length ? `<span class="pill red">${items.length} ${t("newN")}</span>` : ""}</div>
      ${items.length ? items.map(itemCard).join("") : `<div class="empty">${t("allClear")}</div>`}
      <div class="small" style="font-weight:700;margin:18px 0 6px">${t("recent")}</div>
      <ul class="declist">${decs.map((d) => `<li><span class="dot gray"></span><span>${new Date(d.at).toLocaleDateString(LANG === "es" ? "es-PR" : "en-US", { month: "short", day: "numeric" })} · ${esc(d.text)}</span></li>`).join("")}</ul>`;
  }
  update();
  startPolling(update);
}
function itemIdForReport(rid) { const it = reviewItems().find((i) => i.reports.some((r) => r.id === rid)); return it ? it.id : "r:" + rid; }
function itemTitle(it) {
  if (it.kind === "report") { const r = it.reports[0]; return `${typeLabel(r.type)} · ${esc(r.place)}`; }
  return `${it.node.name} · ${LANG === "es" ? "flujo" : "flow"} +${it.alert.pct}%${it.reports.length ? ` + ${it.reports.length} ${LANG === "es" ? "reporte(s)" : "report(s)"}` : ""}`;
}
function itemSub(it) {
  const a = it.alert, parts = [];
  if (a) parts.push(`${a.node} ${LANG === "es" ? "a las" : "at"} ${new Date(a.start).toLocaleTimeString(LANG === "es" ? "es-PR" : "en-US", { hour: "2-digit", minute: "2-digit" })} · ${a.n} ${t("readingsU")}`);
  it.reports.forEach((r) => { const nn = nearestNode(r); parts.push(`${esc(r.by)} · ${r.photo ? "📷" : t("noPhoto")} · ${Math.round(nn.d)} m ${t("from")} ${nn.n.id}`); });
  return parts.join(" · ");
}
function itemCard(it) {
  const tag = it.kind === "grouped" ? `<span class="pill red">${t("grouped")}</span>` : it.kind === "sensor" ? `<span class="pill amber">${t("sensorAlert")}</span>` : `<span class="pill">${t("resReport")}</span>`;
  return `<div class="item"><div class="top">${tag}<div class="grow"></div><a class="btn sm" href="#/review/${encodeURIComponent(it.id)}">${t("review")}</a></div>
    <b>${itemTitle(it)}</b><div class="small muted">${itemSub(it)}</div></div>`;
}

/* ================== Data page ================== */
let dataView = { node: "N-01", range: 7, metric: "flow" };
function Data(arg) {
  if (arg && nodeById(arg)) dataView.node = arg;
  app().innerHTML = opShell("data", `<div id="dp"></div>`);
  wireCommon();
  let chart;
  cleanup.push(() => chart && chart.destroy());
  function draw() {
    const n = nodeById(dataView.node), s = getSettings();
    const all = rowsOf(n.id), since = Date.now() - dataView.range * DAY, rows = all.filter((r) => r.t >= since);
    const det = detect(n.id, s), last = all[all.length - 1], life = batteryLife(all);
    const flagged = (r) => det.flags.has(Math.floor(r.t / HOUR) * HOUR);
    const lostTotal = n.real && last ? last.lost : 0;
    $("#dp").innerHTML = `
      <div class="row" style="flex-wrap:wrap;gap:12px"><h2 style="font-size:24px">${t("nodeData")}</h2>
        <div class="nodes-row">${NODES.map((x) => `<button class="nodepill ${x.id === n.id ? "on" : ""}" data-node="${x.id}"><span class="dot ${nodeState(x.id).status}"></span>${x.id}</button>`).join("")}</div>
        <div class="grow"></div>
        <select class="input" id="rng" style="width:auto;padding:8px 12px">${[[1, "r24"], [7, "r7"], [30, "r30"]].map(([d, k]) => `<option value="${d}" ${d === dataView.range ? "selected" : ""}>${t(k)}</option>`).join("")}</select>
        <button class="btn sm" id="dl">${t("dl")}</button></div>
      <div class="data2">
        <div class="card"><div class="row" style="flex-wrap:wrap"><h3>${n.id} ${esc(n.name)}</h3>${n.real ? `<span class="real-tag">${t("realData")} · ThingSpeak</span>` : `<span class="demo-tag">${t("demo")}</span>`}
            <div class="grow"></div><div class="charttabs">${["flow", "battery", "signal"].map((m) => `<button data-m="${m}" class="${m === dataView.metric ? "on" : ""}">${t(m)}</button>`).join("")}</div></div>
          ${rows.length ? `<div class="chartbox"><canvas id="ch"></canvas></div>` : `<div class="empty">${t("noData")}${n.real && REAL.error ? `<br><span class="small">${esc(REAL.error)}</span>` : ""}</div>`}
          <div class="small muted" style="margin-top:8px">${dataView.metric === "flow" ? t("redBars") : ""}</div></div>
        <div>
          <div class="card stat"><div class="small muted">${t("battery")}</div><div class="v" style="color:${last && last.vbat < s.lowV ? "var(--amber)" : "inherit"}">${last ? round(last.vbat) + " V" : "—"}</div>
            <div class="small muted">${life != null ? `≈ ${life < 1 ? round(life * 24, 0) + " h" : Math.round(life) + (LANG === "es" ? " días" : " days")} ${t("leftRate")}` : t("collecting")}</div></div>
          <div class="card stat"><div class="small muted">${t("signal")}</div><div class="v">${last && last.rssi != null ? last.rssi + " dBm" : "—"}</div>
            <div class="small muted">SNR ${last ? round(last.snr, 1) : "—"} dB · ${signalWord(last)}</div></div>
          <div class="card stat"><div class="small muted">${t("lastRep")}</div><div class="v">${last ? ago(last.t) : "—"}</div>
            <div class="small muted">${lostTotal} ${t("missed")} · ${all.length} ${t("readingsU")}</div></div>
        </div></div>
      <div class="card" style="margin-top:16px"><div class="row"><b>readings.csv</b><span class="small muted">· ${t("showing")} ${Math.min(200, rows.length)} ${t("of")} ${rows.length} ${t("rows")}</span></div>
        <div class="tablewrap"><table class="csv"><thead><tr><th>timestamp</th><th>node</th><th>flow_Lpm</th><th>total_L</th><th>battery_V</th><th>rssi_dBm</th><th>snr_dB</th><th>flag</th></tr></thead><tbody>
        ${rows.slice(-200).reverse().map((r) => `<tr class="${flagged(r) ? "flag" : ""}"><td>${fmtISO(r.t)}</td><td>${n.id}</td><td>${round(r.flow)}</td><td>${round(r.total, 1)}</td><td>${round(r.vbat)}</td><td>${r.rssi ?? "—"}</td><td>${round(r.snr, 1)}</td><td>${flagged(r) ? "flow ↑ alert" : "—"}</td></tr>`).join("")}
        </tbody></table></div></div>`;
    $$("[data-node]").forEach((b) => (b.onclick = () => { dataView.node = b.dataset.node; draw(); }));
    $$("[data-m]").forEach((b) => (b.onclick = () => { dataView.metric = b.dataset.m; draw(); }));
    $("#rng").onchange = (e) => { dataView.range = +e.target.value; draw(); };
    $("#dl").onclick = () => downloadCSV(n, rows, flagged);
    if (chart) { chart.destroy(); chart = null; }
    if (!rows.length) return;
    const ctx = $("#ch");
    if (dataView.metric === "flow") {
      const hrs = det.hrs.filter((h) => h.t >= since);
      const useRaw = n.real && rows.length <= 400;
      const pts = useRaw ? rows.map((r) => ({ x: r.t, y: r.flow, f: flagged(r) })) : hrs.map((h) => ({ x: h.t, y: +h.flow.toFixed(2), f: det.flags.has(h.t) }));
      chart = new Chart(ctx, { type: "bar", data: { datasets: [{ label: "L/min", data: pts, backgroundColor: pts.map((p) => (p.f ? "#e03131" : "#1d6fdc")), borderRadius: 2, barPercentage: 1, categoryPercentage: 0.9 }] },
        options: chartOpts("L/min") });
    } else if (dataView.metric === "battery") {
      chart = new Chart(ctx, { type: "line", data: { datasets: [
        { label: "V", data: rows.filter((r) => r.vbat != null).map((r) => ({ x: r.t, y: r.vbat })), borderColor: "#1f9d55", backgroundColor: "rgba(31,157,85,.08)", fill: true, pointRadius: 0, tension: 0.2 },
        { label: t("lowBatt"), data: [{ x: since, y: s.lowV }, { x: Date.now(), y: s.lowV }], borderColor: "#d98a00", borderDash: [6, 4], pointRadius: 0 }] }, options: chartOpts("V", true) });
    } else {
      chart = new Chart(ctx, { type: "line", data: { datasets: [
        { label: "RSSI (dBm)", data: rows.filter((r) => r.rssi != null).map((r) => ({ x: r.t, y: r.rssi })), borderColor: "#1d6fdc", pointRadius: 0, tension: 0.2, yAxisID: "y" },
        { label: "SNR (dB)", data: rows.filter((r) => r.snr != null).map((r) => ({ x: r.t, y: r.snr })), borderColor: "#8b5cf6", pointRadius: 0, tension: 0.2, yAxisID: "y2" }] },
        options: { ...chartOpts("dBm", true), scales: { ...chartOpts("dBm").scales, y2: { position: "right", grid: { display: false }, title: { display: true, text: "SNR dB" } } } } });
    }
  }
  draw();
  startPolling(() => { if (!document.activeElement || document.activeElement.tagName !== "SELECT") draw(); });
}
function signalWord(l) { if (!l || l.rssi == null) return "—"; const v = l.snr ?? 0; return v > 5 ? (LANG === "es" ? "buena" : "good") : v > -5 ? (LANG === "es" ? "aceptable" : "fair") : (LANG === "es" ? "débil" : "weak"); }
function chartOpts(unit, legend = false) {
  return { responsive: true, maintainAspectRatio: false, animation: false, parsing: true,
    plugins: { legend: { display: legend }, tooltip: { callbacks: { title: (it) => fmtTime(it[0].parsed.x) } } },
    scales: { x: { type: "linear", ticks: { maxTicksLimit: 8, callback: (v) => new Date(v).toLocaleDateString(LANG === "es" ? "es-PR" : "en-US", { weekday: "short", hour: "numeric" }) }, grid: { display: false } },
      y: { beginAtZero: unit === "L/min", title: { display: true, text: unit } } } };
}
function downloadCSV(n, rows, flagged) {
  const head = "timestamp,node,flow_Lpm,total_L,battery_V,rssi_dBm,snr_dB,lost,flag\n";
  const body = rows.map((r) => [new Date(r.t).toISOString(), n.id, r.flow, r.total, r.vbat ?? "", r.rssi ?? "", r.snr ?? "", r.lost ?? 0, flagged(r) ? "alert" : ""].join(",")).join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([head + body], { type: "text/csv" }));
  a.download = `${n.id}_${dataView.range}d.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ================== Settings ================== */
function Settings() {
  const s = getSettings();
  const num = (id, val, unit, step = 1) => `<div class="unit-input"><input class="input" type="number" step="${step}" id="${id}" value="${val}"><em>${unit}</em></div>`;
  app().innerHTML = opShell("settings", `
    <h2 style="font-size:24px">${t("alertSettings")}</h2><p class="muted" style="margin:6px 0 0">${t("setSub")}</p>
    <div class="set3">
      <div class="card"><h3>${t("s_flow")}</h3>
        <label class="field"><span>${t("s_pct")}</span>${num("pct", s.pct, t("pctU"), 10)}</label>
        <label class="field"><span>${t("s_consec")}</span>${num("consec", s.consec, t("readingsU"))}<div class="hint">${t("s_consecH")}</div></label>
        <label class="field"><span>${t("s_floor")}</span>${num("floor", s.floor, "L/min", 0.1)}<div class="hint">${t("s_floorH")}</div></label></div>
      <div class="card"><h3>${t("s_reports")}</h3>
        <label class="field"><span>${t("s_group")}</span>${num("groupM", s.groupM, "m", 10)}<div class="hint">${t("s_groupH")}</div></label>
        <label class="field"><span>${t("s_notify")}</span><select class="input" id="notify"><option value="sms+app">SMS + app</option><option value="app">App</option><option value="sms">SMS</option></select></label>
        <label class="field"><span>${t("s_auto")}</span><select class="input" id="autoreply"><option value="1">${t("on")}</option><option value="0">${t("off")}</option></select></label></div>
      <div class="card"><h3>${t("s_devices")}</h3>
        <label class="field"><span>${t("s_interval")}</span>${num("interval", s.interval, "min", 5)}<div class="hint">${t("s_intervalH")}</div></label>
        <label class="field"><span>${t("s_lowV")}</span>${num("lowV", s.lowV, "V", 0.1)}</label>
        <label class="field"><span>${t("s_offline")}</span>${num("offlineN", s.offlineN, t("missedU"))}</label></div>
    </div>
    <div class="preview" id="pv"></div>
    <div class="row" style="margin-top:16px;flex-wrap:wrap"><span class="small muted">${s.changedBy ? `${t("lastChanged")}: ${esc(s.changedBy)}, ${fmtTime(s.changedAt)}` : ""}</span><div class="grow"></div>
      <button class="btn light" id="rs">${t("reset")}</button><button class="btn" id="sv">${t("saveS")}</button></div>`);
  wireCommon();
  $("#notify").value = s.notify; $("#autoreply").value = s.autoreply ? "1" : "0";
  const read = () => ({ ...s, pct: +$("#pct").value, consec: Math.max(1, Math.round(+$("#consec").value)), floor: +$("#floor").value, groupM: +$("#groupM").value,
    notify: $("#notify").value, autoreply: $("#autoreply").value === "1", interval: +$("#interval").value, lowV: +$("#lowV").value, offlineN: +$("#offlineN").value });
  const preview = () => {
    const v = read(); let a = [], spikes = 0;
    for (const n of NODES) { const d = detect(n.id, v); d.alerts.filter((x) => x.t > Date.now() - 7 * DAY).forEach((x) => a.push(`${n.name} ${new Date(x.t).toLocaleDateString(LANG === "es" ? "es-PR" : "en-US", { weekday: "short" })}`)); spikes += d.spikes; }
    $("#pv").textContent = t("alertsPreview", { a: a.length, list: a.length ? ` (${a.join(", ")})` : "", s: spikes });
  };
  $$("input,select", $("#app")).forEach((el) => (el.oninput = preview));
  preview();
  $("#sv").onclick = () => { save("settings", { ...read(), changedBy: session().name, changedAt: Date.now() }); toast(t("saved")); go("dash"); };
  $("#rs").onclick = () => { localStorage.removeItem("lw_settings"); render(); };
}

/* ================== Review & decide ================== */
function Review(id) {
  const it = reviewItems().find((i) => i.id === id);
  if (!it) { toast(LANG === "es" ? "Este caso ya fue decidido." : "This item was already decided."); return go("dash"); }
  const place = it.node ? it.node.name : it.reports[0].place.replace(/^(Sector|Near|Cerca de)\s+/i, "");
  const users = load("users", {}), residents = 40 + Object.keys(users).length;
  const ev = it.reports.map((r) => { const nn = nearestNode(r); return `<div class="evid"><div class="ph">${r.photo ? `<img src="${r.photo}" alt="">` : "📷 " + t("noPhoto")}</div>
      <div><b>${esc(r.by)} · ${new Date(r.at).toLocaleTimeString(LANG === "es" ? "es-PR" : "en-US", { hour: "2-digit", minute: "2-digit" })} · ${typeLabel(r.type)}</b>
      <div style="margin:4px 0">${r.text ? "“" + esc(r.text) + "”" : `<span class="muted">—</span>`}</div><div class="small muted">📍 ${esc(r.place)} · ${Math.round(nn.d)} m ${t("from")} ${nn.n.id}</div></div></div>`; }).join("");
  const a = it.alert;
  app().innerHTML = opShell("dash", `
    <div class="row" style="flex-wrap:wrap"><a href="#/dash" class="back">← ${t("dashboard")}</a><h2 style="font-size:24px">${esc(place)} · ${it.kind === "report" ? typeLabel(it.reports[0].type) : t("possibleLeak")}</h2>
      <span class="pill ${it.kind === "grouped" ? "red" : it.kind === "sensor" ? "amber" : ""}">${a ? `1 sensor alert` : ""}${a && it.reports.length ? " + " : ""}${it.reports.length ? `${it.reports.length} ${LANG === "es" ? "reporte(s)" : "report(s)"}` : ""}</span></div>
    <div class="rev2">
      <div class="card"><h3>${t("evidence")}</h3>${ev}
        ${a ? `<div class="evid" style="grid-template-columns:1fr"><div><b>${a.node} sensor:</b> ${LANG === "es" ? "flujo" : "flow"} ${round(a.usual)} → ${round(a.peak)} L/min (+${a.pct}%, ${a.n} ${t("readingsU")} ${LANG === "es" ? "seguidas" : "in a row"}) · ${fmtTime(a.start)}</div>
          <div class="chartbox" style="height:200px"><canvas id="mini"></canvas></div><a href="#/data/${a.node}">${t("openData")}</a></div>` : ""}
        <div id="rmap" class="minimap" style="height:240px"></div></div>
      <div class="card"><h3>${t("yourDecision")}</h3>
        ${["dismiss", "monitor", "crew", "resolved"].map((d, i) => `<label class="choice ${i === 2 ? "on" : ""}"><input type="radio" name="d" value="${d}" ${i === 2 ? "checked" : ""}><div><b>${t("d_" + d)}</b><small>${t("d_" + d + "H")}</small></div></label>`).join("")}
        <label class="field" id="visitF" style="margin-top:14px"><span>${t("visit")}</span><input class="input" type="datetime-local" id="visit"></label>
        <label class="field"><span>${t("msgRes")}</span><textarea class="input" id="msg" rows="3"></textarea></label>
        <div class="notify">${t("willNotify")}: ${it.reports.length} ${t("reporters")} + ${residents} ${t("residentsOf")}</div>
        <button class="btn block" id="ok">${t("confirm")}</button></div>
    </div>`);
  wireCommon();
  const tomorrow = new Date(Date.now() + DAY); tomorrow.setHours(9, 0, 0, 0);
  $("#visit").value = new Date(tomorrow - tomorrow.getTimezoneOffset() * MIN).toISOString().slice(0, 16);
  const visitText = () => { const v = new Date($("#visit").value); return isNaN(v) ? "" : v.toLocaleString(LANG === "es" ? "es-PR" : "en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); };
  const fill = () => { const d = $("input[name=d]:checked").value; $$(".choice").forEach((c) => c.classList.toggle("on", c.querySelector("input").checked));
    $("#visitF").classList.toggle("hide", d !== "crew"); $("#msg").value = t("m_" + d, { place, visit: visitText() }); };
  $$("input[name=d]").forEach((r) => (r.onchange = fill)); $("#visit").onchange = fill; fill();
  // map of evidence
  const pts = [...it.reports.map((r) => [r.lat, r.lng]), ...(it.node ? [[it.node.lat, it.node.lng]] : [])];
  const m = baseMap($("#rmap"), { center: { lat: pts[0][0], lng: pts[0][1] }, zoom: 17 });
  drawNetwork(m, { labels: false });
  if (it.node) L.marker([it.node.lat, it.node.lng], { icon: nodeIcon("red") }).addTo(m).bindTooltip(it.node.id, { permanent: true, direction: "right", className: "nlabel", offset: [12, 0] });
  it.reports.forEach((r) => L.marker([r.lat, r.lng], { icon: L.divIcon({ className: "", html: `<div class="rm">💬</div>`, iconSize: [20, 20], iconAnchor: [10, 10] }) }).addTo(m));
  if (pts.length > 1) m.fitBounds(pts, { padding: [40, 40], maxZoom: 18 });
  if (a) {
    const d = detect(a.node), hrs = d.hrs.filter((h) => h.t >= a.start - 10 * HOUR && h.t <= a.t + 4 * HOUR);
    const c = new Chart($("#mini"), { type: "bar", data: { datasets: [{ data: hrs.map((h) => ({ x: h.t, y: +h.flow.toFixed(2) })), backgroundColor: hrs.map((h) => (d.flags.has(h.t) ? "#e03131" : "#1d6fdc")), borderRadius: 3 }] },
      options: { ...chartOpts("L/min"), scales: { ...chartOpts("L/min").scales, x: { type: "linear", grid: { display: false }, ticks: { callback: (v) => new Date(v).toLocaleTimeString(LANG === "es" ? "es-PR" : "en-US", { hour: "numeric" }) } } } } });
    cleanup.push(() => c.destroy());
  }
  $("#ok").onclick = () => {
    const d = $("input[name=d]:checked").value, msg = $("#msg").value.trim(), now = Date.now();
    const newStatus = { dismiss: "decided", monitor: "reviewing", crew: "decided", resolved: "resolved" }[d];
    const ids = new Set(it.reports.map((r) => r.id));
    save("reports", load("reports", []).map((r) => (ids.has(r.id) ? { ...r, status: newStatus, reply: msg || r.reply, decision: d } : r)));
    if (a && d !== "monitor") save("handled", [...load("handled", []), a.id]);
    const notices = load("notices", []);
    if (d === "crew") {
      notices.push({ id: "n" + now, kind: "inspection", title: { en: `🛠 Inspection · ${place} · ${visitText()}`, es: `🛠 Inspección · ${place} · ${visitText()}` }, text: { en: msg, es: msg }, at: now });
      save("status", { level: "maintenance", text: { en: `Planned inspection at ${place}`, es: `Inspección programada en ${place}` }, at: now });
    }
    if (d === "resolved") {
      notices.push({ id: "n" + now, kind: "resolved", title: { en: `✅ Repair completed · ${place}`, es: `✅ Reparación completada · ${place}` }, text: { en: msg, es: msg }, at: now });
      save("status", { level: "normal", text: "", at: now });
    }
    save("notices", notices);
    const label = { dismiss: "dismissed", monitor: "monitoring", crew: "crew scheduled", resolved: "marked resolved" }[d];
    save("decisions", [...load("decisions", []), { at: now, text: `${place} · ${label}${d !== "monitor" ? " → residents notified" : ""}` }]);
    toast(t("decided")); go("dash");
  };
}

/* ================== Start ================== */
seed(); buildSim();
fetchReal().then(() => { if (OPERATOR_PAGES.has(location.hash.replace(/^#\/?/, "").split("/")[0])) render(); });
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
render();
