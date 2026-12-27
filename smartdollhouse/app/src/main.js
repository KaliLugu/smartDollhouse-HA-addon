// Interface : navigation par pièces, sélection d'objets, liaisons avec Home Assistant et commandes.
import { createScene } from "./scene.js";
import { settings, getAuth, startLogin, logout, HAClient } from "./ha.js";
import { MockClient } from "./mock.js";
import { LinkStore } from "./store.js";
import { h, entityCard, isOn, iconOf, svgIcon } from "./controls.js";

const ROOMS = { maison: "Maison", chambre: "Chambre", couloir: "Couloir" };
const $ = id => document.getElementById(id);
const stage = $("stage"), sheet = $("sheet"), roomsNav = $("rooms"), statusEl = $("status");

const sc = createScene(stage, $("c"), $("pins"));
const objById = Object.fromEntries(sc.objects.map(o => [o.id, o]));

const ui = { mode: "use", room: "maison", object: null, search: "" };
let ha = null, store = null;

// ---------- Connexion ----------
async function boot() {
  const cfg = settings.get();
  renderRooms();
  if (cfg.demo) {
    ha = new MockClient();
  } else {
    let auth = null;
    try { auth = await getAuth(cfg.hassUrl, cfg.token); } catch (e) { setStatus("error", e.message); }
    if (!auth) { renderWelcome(cfg); return; }
    ha = new HAClient(cfg.hassUrl, auth);
  }
  store = new LinkStore(ha);
  ha.on("status", ({ status, detail }) => setStatus(status, detail));
  ha.on("states", ids => refreshStates(ids));
  ha.on("registry", () => renderSheet());
  store.onChange(() => { renderSheet(); updatePins(); renderRooms(); });
  try {
    await ha.connect();
    await store.load();
  } catch (e) {
    setStatus("error", e.message);
    renderWelcome(cfg, e.message);
    return;
  }
  renderSheet(); updatePins();
}

function setStatus(status, detail) {
  const txt = { idle: "Hors ligne", connecting: "Connexion…", connected: ha?.demo ? "Démo" : "Connecté", disconnected: "Reconnexion…", error: "Erreur" }[status] || status;
  statusEl.dataset.status = status;
  statusEl.querySelector("span").textContent = txt;
  statusEl.title = detail || txt;
}

// ---------- Pièces ----------
function renderRooms() {
  roomsNav.replaceChildren(...Object.entries(ROOMS).map(([id, name]) => {
    const n = id === "maison" ? null : roomEntities(id).length;
    return h("button", { type: "button", class: "chip", "aria-pressed": String(ui.room === id), onclick: () => goRoom(id) },
      name, n ? h("span", { class: "count" }, String(n)) : null);
  }));
}

function goRoom(id) {
  ui.room = id; ui.object = null; ui.search = "";
  sc.select(null); sc.flyTo(id);
  renderRooms(); renderSheet(); updatePins();
}

function roomOfObjects(room) { return sc.objects.filter(o => o.room === room); }
function roomEntities(room) {
  if (!ha || !store) return [];
  const area = store.areaOfRoom(room);
  const fromObjects = roomOfObjects(room).flatMap(o => store.entitiesOf(o.id));
  const fromArea = area ? [...ha.states.keys()].filter(id => ha.areaOf(id) === area && !ha.hidden(id)) : [];
  return [...new Set([...fromObjects, ...fromArea])];
}

// ---------- Objets ----------
sc.onPick(id => {
  if (!id) { if (ui.object) { ui.object = null; sc.select(null); renderSheet(); } return; }
  const o = objById[id];
  ui.object = id; ui.search = "";
  if (o && ui.room !== "maison" && o.room !== ui.room) { ui.room = o.room; renderRooms(); }
  sc.select(id); sc.focusObject(id);
  renderSheet(); updatePins();
});

function updatePins() {
  sc.setPins(sc.objects.map(o => {
    const ents = store ? store.entitiesOf(o.id) : [];
    const on = ents.some(e => isOn(ha?.states.get(e)));
    if (ents.length) sc.setObjectOn(o.id, on);
    const inRoom = ui.room === "maison" || o.room === ui.room;
    return {
      id: o.id, label: o.name,
      state: ents.length ? (on ? "on" : "off") : "none",
      visible: inRoom && (ui.mode === "link" || ents.length > 0 || ui.object === o.id),
    };
  }));
}

// ---------- Panneau ----------
function closeBtn(onclick) {
  return h("button", { type: "button", class: "close", "aria-label": "Fermer", onclick }, svgIcon("x", 18));
}

function renderSheet() {
  if (!ha) return;
  sheet.hidden = false;
  if (ui.object) sheet.replaceChildren(objectPanel(ui.object));
  else if (ui.room !== "maison") sheet.replaceChildren(roomPanel(ui.room));
  else sheet.replaceChildren(housePanel());
}

function objectPanel(id) {
  const o = objById[id];
  const ents = store.entitiesOf(id);
  const kids = [
    h("header", {}, h("div", {}, h("small", {}, ROOMS[o.room] || ""), h("h2", {}, o.name)),
      closeBtn(() => { ui.object = null; sc.select(null); renderSheet(); updatePins(); })),
  ];
  if (ents.length) {
    kids.push(h("div", { class: "cards" }, ents.map(e => entityCard(ha, e, { onUnlink: ui.mode === "link" ? x => store.unlink(id, x) : null }))));
  } else {
    kids.push(h("p", { class: "muted" }, "Aucune entité Home Assistant liée à cet objet."));
  }
  if (ui.mode === "link" || !ents.length) kids.push(picker(id));
  else kids.push(h("button", { type: "button", class: "btn ghost wide", onclick: () => setMode("link") }, "Modifier les liaisons"));
  if (o.note) kids.push(h("p", { class: "note" }, o.note));
  return h("div", { class: "panel" }, kids);
}

// Menu déroulant de recherche d'entités : celles de la zone liée à la pièce d'abord
function picker(objId) {
  const o = objById[objId];
  const area = store.areaOfRoom(o.room);
  const linked = new Set(store.entitiesOf(objId));
  const list = h("div", { class: "pick-list", role: "listbox", "aria-label": "Entités Home Assistant" });
  const input = h("input", { type: "search", placeholder: "Chercher une entité (nom, pièce, type)…", value: ui.search, "aria-label": "Chercher une entité",
    oninput: e => { ui.search = e.target.value; fill(); } });
  function row(id) {
    const other = store.objectOfEntity(id);
    return h("button", { type: "button", class: "pick", role: "option",
      onclick: () => { ui.search = ""; store.link(objId, id); } },
      h("span", { class: "ico", "data-on": String(isOn(ha.states.get(id))), "aria-hidden": "true" }, iconOf(id)),
      h("span", { class: "name" }, h("b", {}, ha.name(id)), h("small", {}, id + (other && objById[other] ? ` · déjà sur ${objById[other].name}` : ""))),
      h("span", { class: "plus", "aria-hidden": "true" }, "+"));
  }
  function fill() {
    const q = ui.search.trim().toLowerCase();
    const areaName = id => ha.areas.find(a => a.id === ha.areaOf(id))?.name || "";
    const all = [...ha.states.keys()].filter(id => !linked.has(id) && !ha.hidden(id))
      .filter(id => !q || (ha.name(id) + " " + id + " " + areaName(id)).toLowerCase().includes(q));
    const near = area ? all.filter(id => ha.areaOf(id) === area) : [];
    const rest = all.filter(id => !near.includes(id)).sort((a, b) => ha.name(a).localeCompare(ha.name(b), "fr"));
    const groups = [];
    if (near.length) groups.push(h("div", { class: "pick-group" }, `Dans la zone « ${ha.areas.find(a => a.id === area)?.name} »`), ...near.map(row));
    if (rest.length) groups.push(h("div", { class: "pick-group" }, near.length ? "Autres entités" : "Entités"), ...rest.slice(0, 80).map(row));
    if (rest.length > 80) groups.push(h("p", { class: "muted small" }, `${rest.length - 80} autres : affine la recherche.`));
    if (!groups.length) groups.push(h("p", { class: "muted" }, q ? "Aucune entité ne correspond." : "Toutes les entités sont déjà liées."));
    list.replaceChildren(...groups);
  }
  fill();
  return h("div", { class: "picker" }, h("h3", {}, "Lier une entité"), input, list);
}

function roomPanel(room) {
  const area = store.areaOfRoom(room);
  const objs = roomOfObjects(room).filter(o => store.entitiesOf(o.id).length);
  const used = new Set(objs.flatMap(o => store.entitiesOf(o.id)));
  const extra = area ? [...ha.states.keys()].filter(id => ha.areaOf(id) === area && !used.has(id) && !ha.hidden(id)) : [];
  const areaSel = h("select", { id: "area-" + room, onchange: e => store.setRoomArea(room, e.target.value || null) },
    h("option", { value: "" }, "Aucune zone"),
    ...ha.areas.map(a => {
      const other = store.roomOfArea(a.id);
      return h("option", { value: a.id, selected: a.id === area }, a.name + (other && other !== room ? ` (déjà : ${ROOMS[other]})` : ""));
    }));
  const kids = [
    h("header", {}, h("div", {}, h("small", {}, "Pièce"), h("h2", {}, ROOMS[room])), closeBtn(() => goRoom("maison"))),
    h("label", { class: "row field" }, h("span", { class: "lab" }, "Zone Home Assistant"), areaSel),
  ];
  if (objs.length) {
    kids.push(h("h3", {}, "Objets"));
    for (const o of objs) {
      kids.push(h("button", { type: "button", class: "obj-link", onclick: () => sc.onPickProxy(o.id) }, o.name, h("span", { "aria-hidden": "true" }, "›")));
      kids.push(h("div", { class: "cards" }, store.entitiesOf(o.id).map(e => entityCard(ha, e, { compact: true }))));
    }
  }
  if (extra.length) {
    kids.push(h("h3", {}, objs.length ? "Autres entités de la zone" : "Entités de la zone"));
    kids.push(h("div", { class: "cards" }, extra.map(e => entityCard(ha, e))));
  }
  if (!area && !objs.length) kids.push(h("p", { class: "muted" }, "Choisis la zone Home Assistant qui correspond à cette pièce : toutes ses entités apparaîtront ici. Touche un objet dans la maquette pour le lier à une entité précise."));
  else if (area && !extra.length && !objs.length) kids.push(h("p", { class: "muted" }, "Cette zone ne contient aucune entité visible."));
  return h("div", { class: "panel" }, kids);
}

function housePanel() {
  const linkedAreas = new Set(Object.values(store.data.rooms));
  const used = new Set(Object.values(store.data.objects).flat());
  const rooms = Object.keys(ROOMS).filter(r => r !== "maison").map(r => {
    const area = ha.areas.find(a => a.id === store.areaOfRoom(r));
    const ents = roomEntities(r), on = ents.filter(e => isOn(ha.states.get(e))).length;
    return h("button", { type: "button", class: "room-card", onclick: () => goRoom(r) },
      h("b", {}, ROOMS[r]),
      h("small", {}, area ? `Zone « ${area.name} »` : "Aucune zone liée"),
      h("span", { class: "stat" }, ents.length ? `${ents.length} entités · ${on} actives` : "Rien de lié"));
  });
  // le reste de Home Assistant, rangé par zone
  const q = ui.search.trim().toLowerCase();
  const rest = [...ha.states.keys()].filter(id => !used.has(id) && !linkedAreas.has(ha.areaOf(id)) && !ha.hidden(id))
    .filter(id => !q || (ha.name(id) + " " + id).toLowerCase().includes(q));
  const byArea = new Map();
  for (const id of rest) {
    const k = ha.areaOf(id) || "";
    if (!byArea.has(k)) byArea.set(k, []);
    byArea.get(k).push(id);
  }
  const sections = [...byArea.entries()]
    .sort(([a], [b]) => (a ? 0 : 1) - (b ? 0 : 1) || (ha.areas.find(x => x.id === a)?.name || "").localeCompare(ha.areas.find(x => x.id === b)?.name || "", "fr"))
    .map(([area, ids]) => h("details", { class: "area", open: !!q },
      h("summary", {}, ha.areas.find(a => a.id === area)?.name || "Sans zone", h("span", { class: "count" }, String(ids.length))),
      h("div", { class: "cards" }, ids.sort((a, b) => ha.name(a).localeCompare(ha.name(b), "fr")).map(e => entityCard(ha, e, { compact: true })))));
  const search = h("input", { type: "search", id: "house-search", placeholder: "Chercher dans Home Assistant…", value: ui.search, "aria-label": "Chercher une entité",
    oninput: e => { ui.search = e.target.value; const pos = e.target.selectionStart; renderSheet(); const s = $("house-search"); s.focus(); s.setSelectionRange(pos, pos); } });
  return h("div", { class: "panel" },
    h("header", {}, h("div", {}, h("small", {}, ha.demo ? "Mode démo" : "Home Assistant"), h("h2", {}, "Maison"))),
    h("div", { class: "rooms-grid" }, rooms),
    h("h3", {}, "Ailleurs dans Home Assistant"),
    search,
    sections.length ? sections : h("p", { class: "muted" }, q ? "Aucune entité ne correspond." : "Tout est rangé dans les pièces de la maison."));
}

sc.onPickProxy = id => { ui.object = id; sc.select(id); sc.focusObject(id); renderSheet(); updatePins(); };

// Mise à jour en direct sans tout redessiner (on ne touche pas une carte en cours d'utilisation)
function refreshStates(ids) {
  if (!store) return;
  updatePins();
  for (const id of ids) {
    for (const card of sheet.querySelectorAll(`.card[data-entity="${CSS.escape(id)}"]`)) {
      if (card.contains(document.activeElement) && document.activeElement.tagName !== "BUTTON") continue;
      const fresh = entityCard(ha, id, {
        compact: card.dataset.compact === "1",
        onUnlink: card.querySelector(".unlink") && ui.object ? x => store.unlink(ui.object, x) : null,
      });
      card.replaceWith(fresh);
    }
  }
}

// ---------- Mode, réglages, accueil ----------
function setMode(m) {
  ui.mode = m;
  document.querySelectorAll("#mode button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
  renderSheet(); updatePins();
}
document.querySelectorAll("#mode button").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));

const NATIVE = !!window.Capacitor?.isNativePlatform?.();
if (NATIVE) document.getElementById("s-login")?.setAttribute("hidden", "");

function renderWelcome(cfg, error) {
  sheet.hidden = false;
  const token = h("input", { type: "password", id: "w-token", placeholder: "Jeton d'accès longue durée", autocomplete: "off", "aria-label": "Jeton d'accès longue durée" });
  const url = h("input", { type: "url", id: "w-url", value: cfg.hassUrl, "aria-label": "Adresse de Home Assistant" });
  sheet.replaceChildren(h("div", { class: "panel" },
    h("header", {}, h("div", {}, h("small", {}, "Bienvenue"), h("h2", {}, "Connecter Home Assistant"))),
    error ? h("p", { class: "error" }, error) : null,
    h("p", {}, "La maquette fonctionne déjà : tourne autour, touche les pièces. Connecte ton Home Assistant pour piloter tes appareils depuis les objets."),
    h("label", { class: "row field" }, h("span", { class: "lab" }, "Adresse"), url),
    NATIVE ? null : h("button", { type: "button", class: "btn primary wide", onclick: () => { settings.save({ ...cfg, hassUrl: url.value.replace(/\/$/, ""), demo: false }); startLogin(url.value.replace(/\/$/, "")); } }, "Se connecter avec mon compte Home Assistant"),
    h("details", { class: "area", open: NATIVE }, h("summary", {}, NATIVE ? "Jeton d'accès longue durée" : "Ou avec un jeton d'accès longue durée"),
      h("p", { class: "muted small" }, "Dans Home Assistant : ton profil › Sécurité › Jetons d'accès longue durée › Créer un jeton."),
      token,
      h("button", { type: "button", class: "btn wide", onclick: () => { settings.save({ ...cfg, hassUrl: url.value.replace(/\/$/, ""), token: token.value.trim(), demo: false }); location.reload(); } }, "Utiliser ce jeton")),
    h("button", { type: "button", class: "btn ghost wide", onclick: () => { settings.save({ ...cfg, demo: true }); location.reload(); } }, "Essayer avec des appareils fictifs")));
}

const dlg = $("settings");
$("settingsBtn").addEventListener("click", () => {
  const cfg = settings.get();
  $("s-url").value = cfg.hassUrl; $("s-token").value = cfg.token; $("s-demo").checked = cfg.demo;
  $("s-json").value = store ? store.exportJSON() : "";
  $("s-msg").textContent = "";
  dlg.showModal();
});
$("s-save").addEventListener("click", e => {
  e.preventDefault();
  settings.save({ hassUrl: $("s-url").value.trim().replace(/\/$/, ""), token: $("s-token").value.trim(), demo: $("s-demo").checked });
  location.reload();
});
$("s-login").addEventListener("click", e => {
  e.preventDefault();
  const url = $("s-url").value.trim().replace(/\/$/, "");
  settings.save({ hassUrl: url, token: "", demo: false });
  startLogin(url);
});
$("s-logout").addEventListener("click", e => {
  e.preventDefault();
  logout(); settings.save({ ...settings.get(), token: "", demo: false }); location.reload();
});
$("s-copy").addEventListener("click", async e => {
  e.preventDefault();
  try { await navigator.clipboard.writeText($("s-json").value); $("s-msg").textContent = "Liaisons copiées."; }
  catch { $("s-json").select(); $("s-msg").textContent = "Sélectionné : copie avec Ctrl+C."; }
});
$("s-import").addEventListener("click", e => {
  e.preventDefault();
  if (!store) return;
  try { store.importJSON($("s-json").value); $("s-msg").textContent = "Liaisons importées."; }
  catch { $("s-msg").textContent = "Ce texte n'est pas un export de liaisons valide."; }
});
$("s-close").addEventListener("click", () => dlg.close());

addEventListener("keydown", e => {
  if (e.key === "Escape" && !dlg.open && ui.object) { ui.object = null; sc.select(null); renderSheet(); updatePins(); }
});

if (!NATIVE && "serviceWorker" in navigator && isSecureContext) navigator.serviceWorker.register("sw.js").catch(() => {});

boot();
