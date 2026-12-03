"use strict";
// =============================================
// MOVEUP 2.0
// =============================================

// ---------- 1. DATOS Y PERSISTENCIA ----------
// Claves originales (compatibles) + una nueva para la meta semanal.
const ROUTINES_KEY = "moveup-routines", PLAN_KEY = "moveup-weekly-plan",
      HISTORY_KEY = "moveup-training-history", GOAL_KEY = "moveup-goal", CUSTOM_KEY = "moveup-custom-exercises";
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const weekDays = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

// Copia de seguridad única de los datos originales antes de cualquier migración.
try {
  if (!localStorage.getItem("moveup-backup-v1")) {
    const snap = {};
    [ROUTINES_KEY, PLAN_KEY, HISTORY_KEY].forEach(k => { const v = localStorage.getItem(k); if (v) snap[k] = v; });
    if (Object.keys(snap).length) localStorage.setItem("moveup-backup-v1", JSON.stringify(snap));
  }
} catch (e) {}

const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
let routines = load(ROUTINES_KEY, []), weeklyPlan = load(PLAN_KEY, []),
    trainingHistory = load(HISTORY_KEY, []), goal = Number(load(GOAL_KEY, 3)) || 3,
    customs = load(CUSTOM_KEY, []);
if (!Array.isArray(routines)) routines = [];
if (!Array.isArray(weeklyPlan)) weeklyPlan = [];
if (!Array.isArray(trainingHistory)) trainingHistory = [];

function saveAll() {
  try {
    localStorage.setItem(ROUTINES_KEY, JSON.stringify(routines));
    localStorage.setItem(PLAN_KEY, JSON.stringify(weeklyPlan));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(trainingHistory));
    localStorage.setItem(GOAL_KEY, JSON.stringify(goal));
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(customs));
  } catch (e) { toast("No se pudo guardar en este navegador.", 1); }
}

// ---------- 2. CATÁLOGO ----------
// [nombre, músculo, equipo, nivel, descripción, pasos, consejo, series, reps, unidad]
const EX = [
  ["Sentadilla con mancuernas","piernas","weights","Media","Trabaja cuádriceps y glúteos.","Sostén una mancuerna por lado.|Baja con la espalda recta hasta que los muslos queden paralelos.|Empuja con los talones para subir.","Rodillas alineadas con los pies.",3,12],
  ["Flexiones","pecho","none","Media","Fortalece pecho, hombros y tríceps.","Manos al ancho de los hombros.|Cuerpo en línea recta.|Baja el pecho al suelo y empuja.","Apoya las rodillas si aún cuesta.",3,10],
  ["Jalón al pecho","espalda","machine","Media","Ejercicio enfocado en la espalda.","Agarra la barra algo más ancha que los hombros.|Tira hacia el pecho juntando omóplatos.|Sube controlando.","No te balancees.",3,12],
  ["Curl de bíceps","brazos","weights","Fácil","Trabaja los flexores del brazo.","Codos pegados al torso.|Sube la mancuerna hasta el hombro.|Baja lento.","Sin impulso de la espalda.",3,12],
  ["Plancha abdominal","abdomen","none","Media","Estabilidad para abdomen y tronco.","Apoya antebrazos y puntas de pies.|Mantén el cuerpo recto.|Respira con calma.","No dejes caer la cadera.",3,30,"s"],
  ["Extensión de piernas","piernas","machine","Fácil","Enfocado en los cuádriceps.","Ajusta el respaldo.|Extiende las piernas.|Baja despacio.","No bloquees las rodillas de golpe.",3,12],
  ["Press de pecho con mancuernas","pecho","weights","Media","Desarrolla pecho y tríceps.","Acuéstate en un banco.|Empuja las mancuernas hacia arriba.|Baja hasta la altura del pecho.","Mantén los pies firmes.",3,10],
  ["Remo con mancuerna","espalda","weights","Media","Trabaja dorsales y espalda media.","Apoya una mano en el banco.|Lleva la mancuerna a la cadera.|Baja controlando.","Espalda neutra.",3,10],
  ["Press de hombros","hombros","weights","Media","Fortalece los deltoides.","Mancuernas a la altura de las orejas.|Empuja hacia arriba.|Baja con control.","Abdomen firme.",3,10],
  ["Elevaciones laterales","hombros","weights","Fácil","Aísla el deltoides lateral.","Brazos a los lados.|Sube hasta la altura del hombro.|Baja lento.","Usa poco peso.",3,12],
  ["Fondos en banco","brazos","none","Media","Trabaja los tríceps.","Manos en el borde de un banco.|Baja flexionando los codos.|Empuja para subir.","Codos hacia atrás, no abiertos.",3,10],
  ["Zancadas","piernas","none","Fácil","Piernas y glúteos con equilibrio.","Da un paso largo al frente.|Baja la rodilla trasera.|Vuelve al inicio.","Torso erguido.",3,10],
  ["Puente de glúteos","gluteos","none","Fácil","Activa glúteos y femorales.","Acostada, rodillas dobladas.|Sube la cadera apretando glúteos.|Baja lento.","Pausa de 1 segundo arriba.",3,15],
  ["Peso muerto rumano","gluteos","weights","Difícil","Glúteos y femorales con carga.","Mancuernas frente a los muslos.|Lleva la cadera atrás.|Sube empujando la cadera.","Espalda siempre recta.",3,10],
  ["Abdominales (crunch)","abdomen","none","Fácil","Fortalece el abdomen.","Acostada, rodillas dobladas.|Eleva los hombros del suelo.|Baja controlando.","No tires del cuello.",3,15],
  ["Elevación de piernas","abdomen","none","Media","Abdomen bajo.","Acostada boca arriba.|Sube las piernas rectas.|Baja sin tocar el suelo.","Zona lumbar pegada al suelo.",3,12],
  ["Burpees","cuerpo","none","Difícil","Ejercicio completo de alta intensidad.","Agáchate y apoya las manos.|Lleva los pies atrás y haz una flexión.|Salta al subir.","Ve a tu ritmo.",3,8],
  ["Jumping jacks","cuerpo","none","Fácil","Calentamiento de cuerpo completo.","Salta abriendo piernas y brazos.|Vuelve a cerrar.|Mantén el ritmo.","Aterriza suave.",3,30,"s"],
  ["Prensa de piernas","piernas","machine","Media","Piernas con soporte de máquina.","Pies al ancho de los hombros.|Empuja la plataforma.|Regresa sin bloquear rodillas.","No despegues la espalda baja.",3,12],
  ["Press en máquina de pecho","pecho","machine","Fácil","Pecho con trayectoria guiada.","Ajusta el asiento.|Empuja las asas al frente.|Regresa lento.","Hombros atrás.",3,12]
].map(a => ({ name:a[0], m:a[1], e:a[2], l:a[3], desc:a[4], steps:a[5].split("|"), tip:a[6], sets:a[7], reps:a[8], u:a[9] || "" }));
const ML = { pecho:"Pecho", espalda:"Espalda", hombros:"Hombros", brazos:"Brazos", piernas:"Piernas", gluteos:"Glúteos", abdomen:"Abdomen", cuerpo:"Cuerpo completo" };
const EQL = { none:"Ninguno", weights:"Pesas", machine:"Máquina" };
const LEVELS = ["Fácil", "Media", "Difícil"];
// Ejercicios personalizados: se unen a los predeterminados (que nunca se modifican).
const allEx = () => EX.concat(customs.map(c => ({ ...c, tip: "", sets: 3, reps: 10, u: "", custom: true })));
const exByName = n => allEx().find(e => e.name === n);
function cleanCustom(list) {
  const seen = new Set(EX.map(e => nrm(e.name)));
  return (Array.isArray(list) ? list : []).filter(c => c && typeof c.name === "string" && c.name.trim()).map(c => ({
    id: c.id || Date.now() + Math.floor(Math.random() * 1e6), name: c.name.trim().slice(0, 50), desc: String(c.desc || ""),
    m: ML[c.m] ? c.m : "cuerpo", e: EQL[c.e] ? c.e : "none", l: LEVELS.includes(c.l) ? c.l : "Media",
    steps: (Array.isArray(c.steps) ? c.steps : []).map(String).filter(Boolean)
  })).filter(c => { const k = nrm(c.name); if (seen.has(k)) return false; seen.add(k); return true; });
}
const nrm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const clamp = (v, a, b, d) => { v = Math.round(Number(v)); return isNaN(v) ? d : Math.max(a, Math.min(b, v)); };
const fmtReps = i => i.reps + ((exByName(i.name) || {}).u || "");

// Migración: rutinas antiguas solo guardaban nombres (exercises). Se agregan detalles (items).
const uniq = (arr, key) => { const s = new Set(); return arr.filter(x => { const k = key(x); if (k == null) return true; if (s.has(k)) return false; s.add(k); return true; }); };
function normalize() {
  routines = uniq(routines.filter(r => r && typeof r.name === "string" && r.name && Array.isArray(r.exercises)), r => r.id).map(r => {
    let items = Array.isArray(r.items) ? r.items.filter(i => i && i.name).map(i => ({ name: String(i.name), sets: clamp(i.sets, 1, 10, 3), reps: clamp(i.reps, 1, 100, 10), rest: clamp(i.rest, 0, 300, 60) })) : [];
    if (!items.length) items = r.exercises.map(n => { const e = exByName(n); return { name: n, sets: e ? e.sets : 3, reps: e ? e.reps : 10, rest: 60 }; });
    r.items = items; r.exercises = items.map(i => i.name);
    return r;
  });
  weeklyPlan = uniq(weeklyPlan.filter(p => p && p.day && p.routineName), p => p.id);
  trainingHistory = uniq(trainingHistory.filter(x => x && x.completedAt && !isNaN(new Date(x.completedAt))), x => x.sessionId || (x.id != null ? "id" + x.id : null));
}
customs = cleanCustom(customs);
normalize();

// ---------- 3. UTILIDADES ----------
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]);
  }
  kids.flat().forEach(x => { if (x != null && x !== false) e.append(x); });
  return e;
}
function toast(t, err) {
  const e = h("div", { class: "toast" + (err ? " err" : ""), role: err ? "alert" : "status" }, t);
  $("#toasts").append(e); setTimeout(() => e.remove(), 4000);
}
const empty = t => h("p", { class: "empty-routines" }, t);
const di = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;
const wkKey = d => di(d) - ((d.getDay() + 6) % 7);
function isThisWeek(s) { return wkKey(new Date(s)) === wkKey(new Date()); }
const weekCount = () => trainingHistory.filter(r => isThisWeek(r.completedAt)).length;
function streaks() {
  const days = [...new Set(trainingHistory.map(r => di(new Date(r.completedAt))))].sort((a, b) => a - b);
  let max = 0, run = 0;
  days.forEach((d, i) => { run = i && d === days[i - 1] + 1 ? run + 1 : 1; max = Math.max(max, run); });
  const today = di(new Date()); let cur = 0, d = days.includes(today) ? today : today - 1;
  while (days.includes(d)) { cur++; d--; }
  return { cur, max };
}

// ---------- 4. EXPERIENCIA, NIVELES Y LOGROS (derivados de los datos reales) ----------
const STAGES = [{ n: "Palito", min: 0 }, { n: "En progreso", min: 100 }, { n: "Constante", min: 300 }, { n: "Modo bestia", min: 600 }];
// Solo las sesiones reales (con sessionId que no sea de «plan-») dan XP. Registros antiguos o manuales: 0 XP.
const xpOf = r => (r.sessionId && !String(r.sessionId).startsWith("plan-") && typeof r.xp === "number") ? r.xp : 0;
const totalXP = () => trainingHistory.reduce((s, r) => s + xpOf(r), 0);
const stageOf = x => STAGES.reduce((s, st, i) => x >= st.min ? i : s, 0);
const levelOf = x => Math.floor(x / 100) + 1;
function achievements() {
  const n = trainingHistory.length, st = streaks(), perWeek = {};
  trainingHistory.forEach(r => { const k = wkKey(new Date(r.completedAt)); perWeek[k] = (perWeek[k] || 0) + 1; });
  const mx = Math.max(0, ...Object.values(perWeek));
  return [
    { id: "a1", i: "🥇", t: "Primer entrenamiento", ok: n >= 1 },
    { id: "a2", i: "📝", t: "Primera rutina creada", ok: routines.length >= 1 },
    { id: "a3", i: "🔥", t: "3 entrenamientos en una semana", ok: mx >= 3 },
    { id: "a4", i: "🖐️", t: "5 entrenamientos completados", ok: n >= 5 },
    { id: "a5", i: "🏆", t: "10 sesiones completadas", ok: n >= 10 },
    { id: "a6", i: "⚡", t: "Racha de 3 días", ok: st.max >= 3 },
    { id: "a7", i: "🎯", t: "Meta semanal cumplida", ok: mx >= goal && n > 0 }
  ];
}
const achIds = () => achievements().filter(a => a.ok).map(a => a.id);
function announceAch(before) {
  achievements().filter(a => a.ok && !before.includes(a.id)).forEach(a => { toast("🏅 Logro: " + a.t); celebrate(); });
}
function celebrate() {
  $$(".mascot-svg").forEach(s => { s.classList.add("celebrate"); setTimeout(() => s.classList.remove("celebrate"), 2200); });
}

// ---------- 5. MASCOTA (SVG) ----------
function mascot(s) {
  const A = [3, 6, 9, 13][s], T = [4, 8, 13, 19][s], L = [3, 6, 9, 12][s], B = [0, 4, 8, 11][s];
  const arm = s < 2 ? `M60 66 L38 ${s ? 76 : 86} M60 66 L82 ${s ? 76 : 86}` : "M60 66 L36 74 L34 56 M60 66 L84 74 L86 56";
  const mouth = ["M52 40 q4 -5 8 0 t8 0", "M52 38 q8 8 16 0", "M52 39 q10 7 17 -3", "M50 37 q10 14 20 0z"][s];
  return `<svg class="mascot-svg" viewBox="0 0 120 170" role="img" aria-label="Mascota, etapa ${s + 1} de 4">
<path d="M60 66 L60 112" stroke-width="${T}"/><path d="${arm}" stroke-width="${A}"/>
<path d="M60 112 L44 150 M60 112 L76 150 M44 150 l-9 2 M76 150 l9 2" stroke-width="${L}"/>
${B ? `<circle class="fill" cx="45" cy="70" r="${B}"/><circle class="fill" cx="75" cy="70" r="${B}"/>` : ""}
<circle class="skin" cx="60" cy="30" r="20" stroke-width="3"/>
${s ? '<path d="M41 20 q19 -9 38 0" stroke-width="4"/>' : ""}
${s === 3 ? '<path class="dark" d="M44 23 h32 v8 q-4 5 -10 0 h-12 q-6 5 -10 0z"/>' : '<circle class="dark" cx="53" cy="27" r="2.4"/><circle class="dark" cx="67" cy="27" r="2.4"/>'}
<path d="${mouth}" stroke-width="2.5"/></svg>`;
}
const PET_MSG = [
  ["Soy un palito. Entrena y deja de verme así.", "Hoy no se construye el físico viendo Netflix."],
  ["¡Mírame! Estoy dejando de parecer un palito.", "¿Otra vez entrenando? Ya se me está notando."],
  ["No presumo, pero ya tengo hombros.", "Un día más cerca de mi versión final."],
  ["Mis lentes oscuros y yo te saludamos.", "Soy la prueba de que la constancia funciona."]
];
function petMessage() {
  const n = trainingHistory.length, st = stageOf(totalXP());
  if (!n) return "Soy un palito. Registra tu primer entrenamiento y empezamos a cambiar eso.";
  if (weekCount() >= 3) return "Tres entrenamientos esta semana. Ya no somos los mismos.";
  return PET_MSG[st][n % PET_MSG[st].length];
}
function renderPet() {
  const x = totalXP(), s = stageOf(x), nx = STAGES[s + 1];
  $("#pet-art").innerHTML = mascot(s); $("#home-mascot").innerHTML = mascot(s);
  $("#pet-name").textContent = `Etapa ${s + 1}: ${STAGES[s].n}`;
  $("#pet-msg").textContent = petMessage();
  $("#pet-level").textContent = `Nivel ${levelOf(x)} · ${x} XP acumulada`;
  $("#pet-bar").style.width = (nx ? Math.round((x - STAGES[s].min) / (nx.min - STAGES[s].min) * 100) : 100) + "%";
  $("#pet-next").textContent = nx ? `Faltan ${nx.min - x} XP para evolucionar a «${nx.n}».` : "¡Alcanzaste la forma final!";
  $("#pet-acc").textContent = "Accesorios: " + (s === 0 ? "ninguno todavía" : s < 3 ? "cinta en la frente" : "cinta en la frente y lentes oscuros");
}

// ---------- 6. REGISTRO DE ENTRENAMIENTOS ----------
// Único punto de entrada: evita duplicados con sessionId.
function registerWorkout(o) {
  if (!o.sid || !o.done || !o.done.length) return; // sin ejercicios completados no hay registro ni XP
  if (trainingHistory.some(r => r.sessionId === o.sid)) return;
  const beforeLvl = levelOf(totalXP()), beforeStage = stageOf(totalXP()), before = achIds();
  trainingHistory.unshift({
    id: Date.now(), routineId: o.routineId, routineName: o.name, completedAt: new Date().toISOString(),
    durationSec: o.dur, exercisesDone: o.done, xp: 50 + 10 * o.done.length, sessionId: o.sid
  });
  if (o.planId) { const p = weeklyPlan.find(x => x.id === o.planId); if (p) p.done = true; }
  saveAll(); renderAll();
  toast(`+${50 + 10 * o.done.length} XP`); celebrate();
  if (levelOf(totalXP()) > beforeLvl) toast("⬆️ ¡Subiste al nivel " + levelOf(totalXP()) + "!");
  if (stageOf(totalXP()) > beforeStage) toast("💪 ¡Tu mascota evolucionó: " + STAGES[stageOf(totalXP())].n + "!");
  announceAch(before);
}

// ---------- 7. CATÁLOGO: FILTROS, BÚSQUEDA Y DETALLE ----------
let draft = [], editId = null;
function renderCatalog() {
  const q = nrm($("#exercise-search").value.trim()), m = $("#muscle-filter").value,
        eq = $("#equipment-filter").value, lv = $("#level-filter").value;
  const list = allEx().filter(e => (m === "all" || e.m === m) && (eq === "all" || e.e === eq) && (lv === "all" || e.l === lv) && nrm(e.name).includes(q));
  $("#exercise-list").replaceChildren(...list.map(e => {
    const on = draft.some(d => d.name === e.name);
    return h("article", { class: "exercise-card", "data-muscle": e.m, "data-equipment": e.e },
      h("span", { class: "exercise-tag" }, ML[e.m]), e.custom ? h("span", { class: "pill custom" }, "Personalizado") : null, h("h3", {}, e.name), h("p", {}, e.desc),
      h("div", { class: "card-actions" }, h("span", { class: "pill l-" + e.l }, e.l), h("span", { class: "equipment-label pill" }, EQL[e.e])),
      h("div", { class: "card-actions" },
        h("button", { type: "button", class: "secondary-button", onclick: () => showDetail(e) }, "Ver detalle"),
        h("button", { type: "button", class: on ? "primary-button" : "secondary-button", "aria-pressed": String(on), onclick: () => toggleDraft(e.name) }, on ? "En mi rutina ✓" : "Agregar a rutina"),
        e.custom ? h("button", { type: "button", class: "secondary-button", onclick: () => showCustomForm(e) }, "Editar") : null,
        e.custom ? h("button", { type: "button", class: "secondary-button danger", onclick: () => deleteCustom(e) }, "Eliminar") : null));
  }));
  $("#no-exercises").hidden = list.length > 0;
}
function showDetail(e) {
  const d = $("#detail");
  d.replaceChildren(h("h2", {}, e.name),
    h("div", { class: "card-actions" }, h("span", { class: "exercise-tag" }, ML[e.m]), e.custom ? h("span", { class: "pill custom" }, "Personalizado") : null, h("span", { class: "pill l-" + e.l }, e.l), h("span", { class: "pill" }, EQL[e.e])),
    h("p", {}, e.desc), h("ol", {}, e.steps.map(s => h("li", {}, s))),
    e.tip ? h("p", {}, h("b", {}, "Recomendación: "), e.tip) : null, h("p", { class: "muted" }, `Sugerido: ${e.sets} series de ${e.reps}${e.u === "s" ? " segundos" : " repeticiones"}.`),
    h("div", { class: "row" },
      h("button", { type: "button", class: "primary-button", onclick: () => { toggleDraft(e.name); d.close(); } }, draft.some(x => x.name === e.name) ? "Quitar de mi rutina" : "Agregar a rutina"),
      h("button", { type: "button", class: "secondary-button", onclick: () => d.close() }, "Cerrar")));
  d.showModal();
}

function showCustomForm(ex) {
  const d = $("#detail"), v = ex || { name: "", desc: "", m: "cuerpo", e: "none", l: "Media", steps: [] };
  const sel = (id, label, opts, val) => h("div", {}, h("label", { for: id }, label), h("select", { id }, ...opts.map(([k, t]) => { const o = h("option", { value: k }, t); if (k === val) o.selected = true; return o; })));
  d.replaceChildren(h("h2", {}, ex ? "Editar ejercicio" : "Nuevo ejercicio"),
    h("label", { for: "cx-name" }, "Nombre del ejercicio"), h("input", { id: "cx-name", type: "text", maxlength: 50, value: v.name }),
    h("label", { for: "cx-desc" }, "Descripción"), h("input", { id: "cx-desc", type: "text", maxlength: 160, value: v.desc }),
    sel("cx-m", "Grupo muscular", Object.entries(ML), v.m), sel("cx-e", "Equipamiento", Object.entries(EQL), v.e), sel("cx-l", "Dificultad", LEVELS.map(x => [x, x]), v.l),
    h("label", { for: "cx-steps" }, "Instrucciones (un paso por línea)"), h("textarea", { id: "cx-steps", rows: 4 }, v.steps.join("\n")),
    h("p", { id: "cx-error", class: "form-error", role: "alert" }),
    h("div", { class: "row" }, h("button", { type: "button", class: "primary-button", onclick: () => saveCustom(ex) }, "Guardar ejercicio"),
      h("button", { type: "button", class: "secondary-button", onclick: () => d.close() }, "Cancelar")));
  d.showModal();
}
function renameEx(a, b) { // mantiene al día rutinas y borrador cuando se renombra un ejercicio propio
  routines.forEach(r => { r.items.forEach(i => { if (i.name === a) i.name = b; }); r.exercises = r.items.map(i => i.name); });
  draft.forEach(i => { if (i.name === a) i.name = b; });
}
function saveCustom(ex) {
  const name = $("#cx-name").value.trim(), desc = $("#cx-desc").value.trim(), err = $("#cx-error"),
        steps = $("#cx-steps").value.split("\n").map(s => s.trim()).filter(Boolean), miss = [];
  if (!name) miss.push("el nombre"); if (!desc) miss.push("la descripción"); if (!steps.length) miss.push("las instrucciones");
  if (miss.length) { err.textContent = "Falta completar: " + miss.join(", ") + "."; return; }
  if (allEx().some(e => nrm(e.name) === nrm(name) && !(ex && e.custom && e.id === ex.id))) { err.textContent = "Ya existe un ejercicio con ese nombre. Elige otro."; return; }
  const data = { name, desc, steps, m: $("#cx-m").value, e: $("#cx-e").value, l: $("#cx-l").value };
  if (ex) { const c = customs.find(x => x.id === ex.id); if (!c) return; const old = c.name; Object.assign(c, data); if (old !== name) renameEx(old, name); }
  else customs.push({ id: Date.now(), ...data });
  $("#detail").close(); saveAll(); renderAll(); toast(ex ? "Ejercicio actualizado." : "¡Ejercicio agregado al catálogo!");
}
function deleteCustom(ex) {
  if (!confirm(`¿Eliminar tu ejercicio «${ex.name}»? Si ya está en alguna rutina, seguirá ahí con su nombre.`)) return;
  customs = customs.filter(c => c.id !== ex.id); draft = draft.filter(d => d.name !== ex.name);
  saveAll(); renderAll(); toast("Ejercicio eliminado.");
}
$("#add-custom").addEventListener("click", () => showCustomForm());

// ---------- 8. CREADOR DE RUTINAS ----------
function toggleDraft(name) {
  const i = draft.findIndex(d => d.name === name);
  if (i >= 0) draft.splice(i, 1);
  else { const e = exByName(name); draft.push({ name, sets: e.sets, reps: e.reps, rest: 60 }); }
  renderCreator(); renderCatalog();
}
function renderCreator() {
  $("#exercise-chips").replaceChildren(...allEx().map(e => h("button", { type: "button", class: "chip", "aria-pressed": String(draft.some(d => d.name === e.name)), onclick: () => toggleDraft(e.name) }, e.name)));
  const box = $("#draft-list");
  if (!draft.length) { box.replaceChildren(empty("Aún no elegiste ejercicios. Toca los de arriba para agregarlos.")); }
  else box.replaceChildren(...draft.map((d, i) => h("div", { class: "draft-item" },
    h("strong", {}, (i + 1) + ". " + d.name),
    h("div", {}, h("label", {}, "Series"), h("input", { type: "number", min: 1, max: 10, value: d.sets, "data-i": i, "data-k": "sets" })),
    h("div", {}, h("label", {}, "Reps"), h("input", { type: "number", min: 1, max: 100, value: d.reps, "data-i": i, "data-k": "reps" })),
    h("div", {}, h("label", {}, "Descanso (s)"), h("input", { type: "number", min: 0, max: 300, value: d.rest, "data-i": i, "data-k": "rest" })),
    h("div", { class: "card-actions" },
      h("button", { type: "button", class: "mini", "aria-label": "Subir", "data-act": "up", "data-i": i }, "↑"),
      h("button", { type: "button", class: "mini", "aria-label": "Bajar", "data-act": "down", "data-i": i }, "↓"),
      h("button", { type: "button", class: "mini", "aria-label": "Quitar ejercicio", "data-act": "del", "data-i": i }, "✕")))));
}
$("#draft-list").addEventListener("change", ev => {
  const t = ev.target; if (!t.dataset.k) return;
  const lim = { sets: [1, 10, 3], reps: [1, 100, 10], rest: [0, 300, 60] }[t.dataset.k];
  draft[+t.dataset.i][t.dataset.k] = t.value = clamp(t.value, lim[0], lim[1], lim[2]);
});
$("#draft-list").addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return;
  const i = +b.dataset.i, a = b.dataset.act;
  if (a === "del") draft.splice(i, 1);
  else { const j = a === "up" ? i - 1 : i + 1; if (j < 0 || j >= draft.length) return; [draft[i], draft[j]] = [draft[j], draft[i]]; }
  renderCreator(); renderCatalog();
});
function resetCreator() {
  draft = []; editId = null; $("#routine-name").value = ""; $("#routine-desc").value = "";
  $("#create-routine").textContent = "Crear rutina"; $("#creator-title").textContent = "Nueva rutina"; $("#cancel-edit").hidden = true;
  renderCreator(); renderCatalog();
}
function createRoutine() {
  const name = $("#routine-name").value.trim(), desc = $("#routine-desc").value.trim();
  if (!name) return toast("Escribe un nombre para tu rutina.", 1);
  if (!draft.length) return toast("Selecciona al menos un ejercicio.", 1);
  if (routines.some(r => r.id !== editId && r.name.toLowerCase() === name.toLowerCase())) return toast("Ya tienes una rutina con ese nombre.", 1);
  const items = draft.map(d => ({ name: d.name, sets: clamp(d.sets, 1, 10, 3), reps: clamp(d.reps, 1, 100, 10), rest: clamp(d.rest, 0, 300, 60) }));
  const before = achIds(), exercises = items.map(i => i.name);
  if (editId) {
    const r = routines.find(x => x.id === editId);
    if (r) { Object.assign(r, { name, desc, items, exercises }); weeklyPlan.forEach(p => { if (p.routineId === editId) p.routineName = name; }); }
  } else routines.push({ id: Date.now(), name, desc, items, exercises });
  toast(editId ? "Rutina actualizada." : "¡Tu rutina se creó correctamente!");
  resetCreator(); saveAll(); renderAll(); announceAch(before);
}
$("#create-routine").addEventListener("click", createRoutine);
$("#cancel-edit").addEventListener("click", resetCreator);

function displayRoutines() {
  const list = $("#routine-list");
  if (!routines.length) return list.replaceChildren(empty("Todavía no tienes rutinas guardadas. Crea la primera arriba."));
  list.replaceChildren(...routines.map(r => h("article", { class: "routine-card" },
    h("h4", {}, r.name), r.desc ? h("p", { class: "muted" }, r.desc) : null,
    h("p", {}, r.items.length + " ejercicios"),
    h("ul", {}, r.items.map(i => h("li", {}, `${i.name}: ${i.sets}×${fmtReps(i)}, descanso ${i.rest} s`))),
    h("div", { class: "card-actions" },
      h("button", { type: "button", class: "primary-button", onclick: () => startSession(r.id) }, "Entrenar"),
      h("button", { type: "button", class: "secondary-button", onclick: () => editRoutine(r.id) }, "Editar"),
      h("button", { type: "button", class: "secondary-button delete-routine", "data-id": r.id }, "Eliminar rutina")))));
}
function editRoutine(id) {
  const r = routines.find(x => x.id === id); if (!r) return;
  editId = id; draft = r.items.map(i => ({ ...i }));
  $("#routine-name").value = r.name; $("#routine-desc").value = r.desc || "";
  $("#create-routine").textContent = "Guardar cambios"; $("#creator-title").textContent = "Editar rutina"; $("#cancel-edit").hidden = false;
  renderCreator(); renderCatalog(); scrollTo({ top: 0, behavior: "smooth" });
}
$("#routine-list").addEventListener("click", ev => {
  const b = ev.target.closest(".delete-routine"); if (!b) return;
  const id = Number(b.dataset.id), r = routines.find(x => x.id === id); if (!r) return;
  if (!confirm(`¿Eliminar la rutina «${r.name}»? Tu historial se conserva.`)) return;
  routines = routines.filter(x => x.id !== id);
  if (editId === id) resetCreator();
  saveAll(); renderAll(); toast("Rutina eliminada.");
});

// ---------- 9. TEMPORIZADOR GLOBAL (un solo intervalo) ----------
const T = { end: 0, left: 1200, total: 1200, iv: null, run: false };
const fmtT = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
function drawT() {
  const t = fmtT(T.left);
  $("#timer-display").textContent = t;
  $("#timer-ring").style.strokeDashoffset = 326.7 * (1 - (T.total ? T.left / T.total : 0));
  const r = $("#rest-time"); if (r) r.textContent = T.run ? t : (T.left <= 0 ? "¡listo!" : T.left === T.total ? "sin descanso activo" : "en pausa " + t);
  $("#timer-start").disabled = T.run;
}
function stopIv() { clearInterval(T.iv); T.iv = null; T.run = false; }
function tick() {
  T.left = Math.max(0, Math.round((T.end - Date.now()) / 1000));
  if (T.left <= 0) { stopIv(); timerDone(); }
  drawT();
}
function startTimer(sec) {
  if (sec != null) { if (sec <= 0) return; T.total = T.left = sec; }
  if (T.left <= 0) T.left = T.total;
  if (T.left <= 0) return toast("Configura un tiempo mayor a cero para iniciar.", 1);
  stopIv(); T.end = Date.now() + T.left * 1000; T.run = true; T.iv = setInterval(tick, 250);
  $("#timer-display").classList.remove("flash"); drawT();
}
function resetTimer() {
  stopIv();
  const m = clamp($("#timer-minutes").value, 0, 180, 20), s = clamp($("#timer-seconds").value, 0, 59, 0);
  $("#timer-minutes").value = m; $("#timer-seconds").value = s;
  T.total = T.left = m * 60 + s; $("#timer-display").classList.remove("flash"); drawT();
}
function timerDone() {
  $("#timer-display").classList.add("flash"); toast(sess ? "⏱️ Descanso terminado. ¡A la siguiente serie!" : "⏱️ ¡Tiempo terminado! Buen trabajo.");
  if ($("#timer-sound").checked) try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(); o.connect(c.destination); o.frequency.value = 880; o.start(); o.stop(c.currentTime + 0.4); } catch (e) {}
}
$("#timer-start").addEventListener("click", () => startTimer());
$("#timer-pause").addEventListener("click", () => { if (!T.run) return; T.left = Math.max(0, Math.round((T.end - Date.now()) / 1000)); stopIv(); drawT(); });
$("#timer-reset").addEventListener("click", resetTimer);
$("#timer-minutes").addEventListener("change", resetTimer);
$("#timer-seconds").addEventListener("change", resetTimer);

// ---------- 10. SESIÓN DE ENTRENAMIENTO ----------
let sess = null;
function renderSessionPicker() {
  const sel = $("#session-routine"), prev = sel.value;
  sel.replaceChildren(...(routines.length ? routines.map(r => h("option", { value: r.id }, r.name)) : [h("option", { value: "" }, "Aún no tienes rutinas")]));
  if (routines.some(r => String(r.id) === prev)) sel.value = prev;
  $("#session-start").disabled = !routines.length;
}
function startSession(id, planId) {
  const r = routines.find(x => x.id === Number(id));
  if (!r) return toast("No se encontró esa rutina. Puede que la hayas eliminado.", 1);
  if (sess && !confirm("Ya hay una sesión en curso. ¿Reemplazarla?")) return;
  sess = { r, i: 0, set: 1, done: [], t0: Date.now(), sid: "s" + Date.now() + Math.random().toString(36).slice(2, 6), planId };
  location.hash = "#entrenar"; renderSession();
}
function renderSession() {
  const box = $("#session-box"); $("#session-picker").hidden = !!sess; box.hidden = !sess;
  if (!sess) return;
  const items = sess.r.items, it = items[sess.i], pct = Math.round(sess.done.length / items.length * 100);
  box.replaceChildren(h("h2", {}, sess.r.name),
    h("div", { class: "bar" }, h("i", { style: `width:${pct}%` })),
    h("p", { class: "muted" }, `${sess.done.length} de ${items.length} ejercicios completados`),
    h("p", { class: "sess-now" }, it.name),
    h("p", {}, `Serie ${sess.set} de ${it.sets} · ${fmtReps(it)} repeticiones · descanso ${it.rest} s`),
    h("div", { class: "rest-box" }, "Descanso: ", h("span", { id: "rest-time" }, "--")),
    h("ul", { class: "sess-list" }, items.map((x, i) => h("li", { class: sess.done.includes(x.name) ? "ok" : i === sess.i ? "cur" : "" }, x.name + (i === sess.i ? " (actual)" : "")))),
    h("div", { class: "row" },
      h("button", { type: "button", class: "primary-button", onclick: doneSet }, "Serie completada"),
      h("button", { type: "button", class: "secondary-button", onclick: () => nextExercise(false) }, "Siguiente ejercicio"),
      h("button", { type: "button", class: "secondary-button", onclick: finishSession }, "Finalizar sesión"),
      h("button", { type: "button", class: "secondary-button", onclick: abandonSession }, "Abandonar sesión")));
  drawT();
}
function doneSet() {
  if (!sess) return;
  const it = sess.r.items[sess.i];
  if (sess.set < it.sets) { sess.set++; if (it.rest > 0) startTimer(it.rest); else if (T.run) { stopIv(); resetTimer(); } renderSession(); }
  else { sess.done.push(it.name); nextExercise(true); }
}
function nextExercise(restAfter) {
  if (!sess) return;
  const rest = sess.r.items[sess.i].rest;
  if (sess.i >= sess.r.items.length - 1) return finishSession();
  sess.i++; sess.set = 1;
  if (restAfter && rest > 0) startTimer(rest); else if (T.run) { stopIv(); resetTimer(); }
  renderSession();
}
function abandonSession() {
  if (!sess || !confirm("¿Abandonar la sesión? No se registrará ningún entrenamiento ni XP.")) return;
  sess = null; stopIv(); resetTimer(); renderSession(); toast("Sesión abandonada. No se registró nada.");
}
function finishSession() {
  if (!sess) return; // evita registros duplicados por doble clic
  const s = sess; sess = null; stopIv(); resetTimer();
  if (!s.done.length) { renderSession(); return toast("No completaste ningún ejercicio, así que la sesión no se registró."); }
  registerWorkout({ routineId: s.r.id, name: s.r.name, sid: s.sid, dur: Math.round((Date.now() - s.t0) / 1000), done: s.done, planId: s.planId });
  renderSession();
}
$("#session-start").addEventListener("click", () => startSession($("#session-routine").value));

// ---------- 11. PLANIFICADOR ----------
function loadPlannerRoutines() {
  const sel = $("#planner-routine"), prev = sel.value;
  sel.replaceChildren(h("option", { value: "" }, "Selecciona una rutina"), ...routines.map(r => h("option", { value: r.id }, r.name)));
  if (routines.some(r => String(r.id) === prev)) sel.value = prev;
}
function displayWeeklyPlan() {
  const box = $("#weekly-plan-list"), today = weekDays[(new Date().getDay() + 6) % 7];
  box.replaceChildren(...weekDays.map(day => h("article", { class: "plan-day-card" + (day === today ? " today" : "") }, h("h4", {}, day),
    ...(weeklyPlan.filter(w => w.day === day).map(w => h("div", { class: "planned-workout" + (w.done ? " is-done" : "") },
      h("span", {}, (w.done ? "✓ " : "") + w.routineName),
      h("div", { class: "planned-workout-actions" },
        w.done ? null : h("button", { type: "button", onclick: () => startSession(w.routineId, w.id) }, "Comenzar"),
        w.done ? null : h("button", { type: "button", class: "complete-workout", "data-id": w.id }, "Completar"),
        h("button", { type: "button", class: "delete-workout", "data-id": w.id }, "Eliminar")))))
  )));
  if (!weeklyPlan.length) box.before(empty("Todavía no has organizado tus entrenamientos. Elige un día y una rutina arriba."));
  $$("#planificador .empty-routines").forEach((p, i) => { if (i > 0 || weeklyPlan.length) p.remove(); });
}
function assignRoutine() {
  const day = $("#planner-day").value, rid = Number($("#planner-routine").value);
  if (!day || !$("#planner-routine").value) return toast("Selecciona un día y una rutina.", 1);
  const r = routines.find(x => x.id === rid);
  if (!r) { loadPlannerRoutines(); return toast("No se encontró la rutina seleccionada.", 1); }
  if (weeklyPlan.some(w => w.day === day && w.routineId === rid && !w.done)) return toast("Esa rutina ya está pendiente ese día.", 1);
  weeklyPlan.push({ id: Date.now(), day, routineId: r.id, routineName: r.name, done: false });
  saveAll(); renderAll(); $("#planner-day").value = ""; $("#planner-routine").value = "";
  toast("¡Entrenamiento agregado a tu plan semanal!");
}
$("#assign-routine").addEventListener("click", assignRoutine);
$("#weekly-plan-list").addEventListener("click", ev => {
  const del = ev.target.closest(".delete-workout"), comp = ev.target.closest(".complete-workout");
  if (!del && !comp) return;
  const id = Number((del || comp).dataset.id), w = weeklyPlan.find(x => x.id === id); if (!w) return;
  if (comp) { // solo marca el estado: no registra entrenamiento ni da XP
    if (w.done) return;
    w.done = true; saveAll(); renderAll();
    toast("Marcado como completado. Para ganar XP, usa «Comenzar» y entrena la rutina.");
  } else { weeklyPlan = weeklyPlan.filter(x => x.id !== id); saveAll(); renderAll(); }
});

// ---------- 12. HISTORIAL, LOGROS Y DASHBOARD ----------
function displayTrainingHistory() {
  const f = $("#history-filter").value, now = Date.now();
  const list = trainingHistory.filter(r => f === "all" || (f === "week" ? isThisWeek(r.completedAt) : now - new Date(r.completedAt) <= 30 * 864e5));
  const mins = Math.round(list.reduce((s, r) => s + (r.durationSec || 0), 0) / 60);
  $("#history-summary").textContent = list.length ? `${list.length} entrenamientos · ${mins} min registrados · mejor racha: ${streaks().max} días` : "";
  const box = $("#history-list");
  if (!list.length) return box.replaceChildren(empty(trainingHistory.length ? "No hay entrenamientos en este periodo." : "Aún no has registrado entrenamientos. Cuando completes uno, aparecerá aquí."));
  box.replaceChildren(...list.map(r => h("article", { class: "history-item" },
    h("strong", {}, r.routineName),
    h("span", {}, new Date(r.completedAt).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })),
    h("span", {}, [r.durationSec ? Math.max(1, Math.round(r.durationSec / 60)) + " min" : "sin duración", Array.isArray(r.exercisesDone) && r.exercisesDone.length ? r.exercisesDone.length + " ejercicios" : null, xpOf(r) + " XP"].filter(Boolean).join(", ")))));
}
function renderBadges() {
  $("#badges").replaceChildren(...achievements().map(a => h("div", { class: "badge" + (a.ok ? " on" : "") }, h("b", {}, a.i), a.t, h("div", {}, a.ok ? "Desbloqueado" : "Bloqueado"))));
}
function updateDashboardStats() {
  const wk = trainingHistory.filter(r => isThisWeek(r.completedAt)), x = totalXP(), st = streaks();
  $("#stat-workouts").textContent = wk.length;
  $("#stat-routines").textContent = routines.length;
  $("#stat-time").textContent = Math.round(wk.reduce((s, r) => s + (r.durationSec || 0), 0) / 60) + " min";
  $("#stat-streak").textContent = st.cur; $("#stat-xp").textContent = x;
  $("#greeting").textContent = trainingHistory.length ? `¡Hola de nuevo! Llevas ${trainingHistory.length} entrenamientos.` : "¡Hola! Bienvenida a MoveUp.";
  // Objetivo semanal
  $("#goal-input").value = goal;
  const pct = Math.min(100, Math.round(wk.length / goal * 100));
  $("#goal-bar").style.width = pct + "%";
  $("#goal-text").textContent = `${wk.length} de ${goal} entrenamientos (${pct}%). ` + (pct >= 100 ? "¡Meta cumplida! Eres un monstruo." : wk.length ? "Buen ritmo, sigue así." : "Aún no empiezas esta semana. Hoy es buen día.");
  // Gráfica semanal
  const counts = weekDays.map((_, i) => wk.filter(r => (new Date(r.completedAt).getDay() + 6) % 7 === i).length), mx = Math.max(1, ...counts);
  $("#week-chart").replaceChildren(...counts.map((n, i) => h("div", { title: `${weekDays[i]}: ${n}` }, h("b", { style: `height:${n / mx * 85}%` }), "LMXJVSD"[i] + " " + n)));
  // Próxima actividad
  const t0 = (new Date().getDay() + 6) % 7; let next = null;
  for (let k = 0; k < 7 && !next; k++) { const d = weekDays[(t0 + k) % 7], p = weeklyPlan.find(w => w.day === d && !w.done); if (p) next = { p, d, k }; }
  const btn = $("#hero-action");
  if (next) {
    $("#hero-title").textContent = next.p.routineName;
    $("#hero-sub").textContent = next.k === 0 ? "Está programada para hoy." : "Próxima actividad: " + next.d + ".";
    btn.textContent = "Comenzar ahora"; btn.onclick = () => startSession(next.p.routineId, next.p.id);
  } else {
    $("#hero-title").textContent = "Tu próximo entrenamiento";
    $("#hero-sub").textContent = routines.length ? "No tienes actividades pendientes. Programa una en tu plan." : "Crea tu primera rutina para empezar.";
    btn.textContent = routines.length ? "Planificar entrenamiento" : "Crear rutina";
    btn.onclick = () => { location.hash = routines.length ? "#planificador" : "#rutinas"; };
  }
}

// ---------- 13. RESPALDO ----------
$("#export-data").addEventListener("click", () => {
  const data = { app: "moveup", version: 2, exportedAt: new Date().toISOString(), routines, plan: weeklyPlan, history: trainingHistory, goal, customExercises: customs };
  const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })), download: "moveup-respaldo-" + new Date().toISOString().slice(0, 10) + ".json" });
  document.body.append(a); a.click(); a.remove(); toast("Respaldo exportado.");
});
$("#import-data").addEventListener("change", ev => {
  const file = ev.target.files[0]; ev.target.value = ""; if (!file) return;
  const fr = new FileReader();
  fr.onload = () => {
    let d; try { d = JSON.parse(fr.result); } catch (e) { return toast("El archivo no es un JSON válido.", 1); }
    if (!d || d.app !== "moveup" || !Array.isArray(d.routines) || !Array.isArray(d.plan) || !Array.isArray(d.history)) return toast("El archivo no tiene el formato de un respaldo de MoveUp.", 1);
    const okR = d.routines.every(r => r && typeof r.name === "string" && Array.isArray(r.exercises)),
          okP = d.plan.every(p => p && p.day && p.routineName),
          okH = d.history.every(x => x && x.completedAt && !isNaN(new Date(x.completedAt)));
    if (!okR || !okP || !okH) return toast("El respaldo contiene registros incompletos. No se importó nada.", 1);
    if (d.customExercises !== undefined && (!Array.isArray(d.customExercises) || !d.customExercises.every(c => c && typeof c.name === "string"))) return toast("Los ejercicios personalizados del respaldo no son válidos. No se importó nada.", 1);
    if (!confirm(`Esto reemplazará tus datos actuales (${routines.length} rutinas, ${trainingHistory.length} entrenamientos) por los del respaldo (${d.routines.length} rutinas, ${d.history.length} entrenamientos). ¿Continuar?`)) return;
    try { localStorage.setItem("moveup-backup-pre-import", JSON.stringify({ routines, plan: weeklyPlan, history: trainingHistory, goal, customExercises: customs })); } catch (e) {}
    routines = d.routines; weeklyPlan = d.plan; trainingHistory = d.history; goal = clamp(d.goal, 1, 14, 3);
    if (Array.isArray(d.customExercises)) customs = cleanCustom(d.customExercises); // respaldos antiguos sin este campo conservan los actuales
    normalize(); saveAll(); resetCreator(); renderAll(); toast("Respaldo importado correctamente.");
  };
  fr.readAsText(file);
});

// ---------- 14. NAVEGACIÓN Y ARRANQUE ----------
function route() {
  const id = location.hash.slice(1), t = $$(".view").some(v => v.id === id) ? id : "inicio";
  $$(".view").forEach(v => { v.hidden = v.id !== t; });
  $$(".sidebar nav a").forEach(a => { const on = a.hash === "#" + t; a.classList.toggle("active", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  scrollTo(0, 0);
}
function renderAll() {
  renderCreator(); displayRoutines(); loadPlannerRoutines(); renderSessionPicker(); displayWeeklyPlan();
  displayTrainingHistory(); renderBadges(); updateDashboardStats(); renderPet(); renderCatalog(); renderSession();
}
["#exercise-search"].forEach(s => $(s).addEventListener("input", renderCatalog));
["#muscle-filter", "#equipment-filter", "#level-filter"].forEach(s => $(s).addEventListener("change", renderCatalog));
$("#history-filter").addEventListener("change", displayTrainingHistory);
$("#goal-input").addEventListener("change", e => { goal = clamp(e.target.value, 1, 14, 3); saveAll(); updateDashboardStats(); renderBadges(); });
window.addEventListener("hashchange", route);

renderAll(); resetTimer(); route();
