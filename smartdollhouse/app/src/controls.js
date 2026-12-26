// Cartes de contrôle d'une entité Home Assistant, selon son domaine.
// Les textes venant de HA (noms, états, options) sont toujours insérés comme texte, jamais comme HTML.

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k in el && typeof v !== "string") el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

const ON_STATES = new Set(["on", "open", "opening", "playing", "heat", "cool", "heat_cool", "auto", "dry", "fan_only", "cleaning", "unlocked", "home", "buffering"]);
export const isOn = s => !!s && ON_STATES.has(s.state);
export const domainOf = id => id.split(".")[0];

const LABELS = {
  on: "Allumé", off: "Éteint", unavailable: "Indisponible", unknown: "—", open: "Ouvert", opening: "Ouverture…",
  closed: "Fermé", closing: "Fermeture…", locked: "Verrouillé", unlocked: "Déverrouillé", jammed: "Bloqué",
  playing: "En lecture", paused: "En pause", idle: "Inactif", standby: "Veille", buffering: "Chargement…",
  heat: "Chauffe", cool: "Froid", heat_cool: "Chaud/froid", auto: "Auto", dry: "Déshumidification", fan_only: "Ventilation",
  docked: "À la base", cleaning: "Nettoyage", returning: "Retour à la base", error: "Erreur",
  home: "Présent", not_home: "Absent", above_horizon: "Jour", below_horizon: "Nuit",
  cloudy: "Nuageux", sunny: "Soleil", rainy: "Pluie", partlycloudy: "Éclaircies", snowy: "Neige", fog: "Brouillard",
};
const BIN = {
  door: ["Ouverte", "Fermée"], window: ["Ouverte", "Fermée"], opening: ["Ouvert", "Fermé"], garage_door: ["Ouverte", "Fermée"],
  motion: ["Mouvement", "Rien"], occupancy: ["Occupé", "Libre"], presence: ["Présent", "Absent"],
  moisture: ["Humide", "Sec"], smoke: ["Fumée !", "OK"], problem: ["Problème", "OK"], plug: ["Branché", "Débranché"],
  connectivity: ["Connecté", "Déconnecté"], battery: ["Batterie faible", "OK"], light: ["Lumière", "Sombre"],
};

export function stateText(s) {
  if (!s) return "Introuvable";
  const d = domainOf(s.entity_id), a = s.attributes || {};
  if (s.state === "unavailable" || s.state === "unknown") return LABELS[s.state];
  if (d === "sensor" || d === "number" || d === "input_number") {
    const n = Number(s.state);
    const v = Number.isFinite(n) ? n.toLocaleString("fr-FR", { maximumFractionDigits: 2 }) : s.state;
    return a.unit_of_measurement ? `${v} ${a.unit_of_measurement}` : v;
  }
  if (d === "binary_sensor") {
    const pair = BIN[a.device_class] || ["Actif", "Inactif"];
    return s.state === "on" ? pair[0] : pair[1];
  }
  if (d === "climate") return `${LABELS[s.state] || s.state}${a.current_temperature != null ? ` · ${a.current_temperature} °C` : ""}`;
  if (d === "weather") return `${LABELS[s.state] || s.state}${a.temperature != null ? ` · ${a.temperature} ${a.temperature_unit || "°C"}` : ""}`;
  if (d === "cover" && a.current_position != null && s.state === "open") return `Ouvert à ${a.current_position} %`;
  if (d === "light" && s.state === "on" && a.brightness) return `Allumé · ${Math.round(a.brightness / 2.55)} %`;
  if (["button", "input_button", "scene"].includes(d)) return "";
  if (d === "media_player" && a.media_title && ["playing", "paused"].includes(s.state)) return `${LABELS[s.state]} · ${a.media_title}`;
  return LABELS[s.state] || s.state;
}

// Icônes dessinées en SVG (24×24), pour un rendu identique sur tous les appareils
const P = {
  bulb: "M9 21h6v-1H9zm3-19a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2z",
  power: "M11 3h2v10h-2zm5.5 2.3 1.4 1.4A8 8 0 1 1 6.1 6.7l1.4 1.4A6 6 0 1 0 16.5 5.3z",
  fan: "M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm1-9c4 0 5 3 3 6l-2 2a3 3 0 0 0-2-1V3zm9 10c0 4-3 5-6 3l-2-2a3 3 0 0 0 1-2h7zm-10 9c-4 0-5-3-3-6l2-2a3 3 0 0 0 2 1v7zM2 12c0-4 3-5 6-3l2 2a3 3 0 0 0-1 2H2z",
  cover: "M4 3h16v18h-2V5H6v16H4zm3 3h10v2H7zm0 4h10v2H7zm0 4h10v2H7z",
  thermo: "M10 4a2 2 0 0 1 4 0v9.3a4 4 0 1 1-4 0zm2 11a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  play: "M8 5v14l11-7z",
  lock: "M7 10V7a5 5 0 0 1 10 0v3h1v11H6V10zm2 0h6V7a3 3 0 0 0-6 0z",
  gauge: "M12 4a9 9 0 0 0-9 9h2a7 7 0 0 1 14 0h2a9 9 0 0 0-9-9zm4.2 3.4-5 5.2A2 2 0 1 0 13.6 15z",
  dot: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z",
  camera: "M3 7h4l2-3h6l2 3h4v13H3zm9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  star: "M12 3l2.6 6 6.4.5-4.9 4.2 1.5 6.3L12 16.7 6.4 20l1.5-6.3L3 9.5 9.4 9z",
  list: "M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z",
  hash: "M10 3 9 8H5v2h3.6l-.8 4H4v2h3.4L6.6 21h2l.8-5h4l-.8 5h2l.8-5H20v-2h-3.6l.8-4H21V8h-3.4l.8-5h-2l-.8 5h-4l.8-5zm.2 7h4l-.8 4h-4z",
  cloud: "M7 18a5 5 0 0 1-.6-10A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z",
  person: "M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-8 18a8 8 0 0 1 16 0z",
  robot: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8z",
  x: "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z",
  prev: "M6 6h2v12H6zm3.5 6L18 6v12z",
  next: "M16 6h2v12h-2zM6 6l8.5 6L6 18z",
  pause: "M7 5h4v14H7zm6 0h4v14h-4z",
  up: "M12 7l7 8H5z",
  down: "M12 17l-7-8h14z",
  stop: "M7 7h10v10H7z",
  gear: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8 3-2-.4-.7-1.6 1.2-1.7-1.8-1.8L15 6.7 13.4 6 13 4h-2l-.4 2-1.6.7-1.7-1.2-1.8 1.8L6.7 9 6 10.6 4 11v2l2 .4.7 1.6-1.2 1.7 1.8 1.8L9 17.3l1.6.7.4 2h2l.4-2 1.6-.7 1.7 1.2 1.8-1.8-1.2-1.7.7-1.6 2-.4z",
};
const ICON = {
  light: "bulb", switch: "power", input_boolean: "power", siren: "power", fan: "fan", cover: "cover", climate: "thermo",
  media_player: "play", lock: "lock", sensor: "gauge", binary_sensor: "dot", camera: "camera", scene: "star", script: "play",
  button: "dot", input_button: "dot", vacuum: "robot", select: "list", input_select: "list", number: "hash", input_number: "hash",
  automation: "gear", weather: "cloud", person: "person", device_tracker: "person",
};
export function svgIcon(name, size = 20) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("width", size); svg.setAttribute("height", size); svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", P[name] || P.dot); path.setAttribute("fill", "currentColor");
  svg.append(path);
  return svg;
}
export function iconOf(id) {
  return svgIcon(ICON[domainOf(id)] || "dot");
}

function toggle(ha, s, label = "Allumer / éteindre") {
  const d = domainOf(s.entity_id);
  return h("button", {
    class: "switch", type: "button", role: "switch", "aria-checked": String(s.state === "on"), "aria-label": label,
    disabled: s.state === "unavailable",
    onclick: () => ha.call(["light", "switch", "fan", "input_boolean", "automation", "siren", "humidifier"].includes(d) ? d : "homeassistant",
      s.state === "on" ? "turn_off" : "turn_on", { entity_id: s.entity_id }),
  }, h("span"));
}

function slider(label, value, min, max, step, onchange, fmt = v => v) {
  const out = h("output", {}, fmt(value));
  const input = h("input", { type: "range", min, max, step, value, "aria-label": label,
    oninput: e => { out.textContent = fmt(+e.target.value); },
    onchange: e => onchange(+e.target.value) });
  return h("label", { class: "row slider" }, h("span", { class: "lab" }, label), input, out);
}

function select(label, value, options, onchange, text = o => o) {
  const sel = h("select", { "aria-label": label, onchange: e => onchange(e.target.value) },
    ...options.map(o => h("option", { value: o, selected: o === value }, text(o))));
  return h("label", { class: "row" }, h("span", { class: "lab" }, label), sel);
}

const btn = (text, onclick, cls = "") => h("button", { type: "button", class: "btn " + cls, onclick }, text);

export function entityCard(ha, id, { onUnlink, compact } = {}) {
  const s = ha.states.get(id);
  const d = domainOf(id), a = s?.attributes || {};
  const call = (service, data = {}) => ha.call(d, service, { entity_id: id, ...data });
  const head = h("div", { class: "head" },
    h("span", { class: "ico", "data-on": String(isOn(s)), "aria-hidden": "true" }, iconOf(id)),
    h("span", { class: "name" }, h("b", {}, ha.name(id)), h("small", {}, stateText(s))),
  );
  const body = h("div", { class: "body" });
  const card = h("div", { class: "card", "data-entity": id, "data-domain": d, "data-compact": compact ? "1" : "" }, head, body);

  if (!s) {
    body.append(h("p", { class: "muted" }, `L'entité ${id} n'existe plus dans Home Assistant.`));
  } else if (s.state === "unavailable") {
    body.append(h("p", { class: "muted" }, "Indisponible dans Home Assistant."));
  } else if (d === "light") {
    head.append(toggle(ha, s));
    const modes = a.supported_color_modes || [];
    if (!compact && s.state === "on" && modes.some(m => m !== "onoff")) {
      body.append(slider("Luminosité", Math.round((a.brightness || 0) / 2.55), 1, 100, 1, v => call("turn_on", { brightness_pct: v }), v => v + " %"));
      if (modes.includes("color_temp") && a.min_color_temp_kelvin) {
        body.append(slider("Température", a.color_temp_kelvin || 3000, a.min_color_temp_kelvin, a.max_color_temp_kelvin, 50, v => call("turn_on", { color_temp_kelvin: v }), v => v + " K"));
      }
      if (modes.some(m => ["hs", "rgb", "rgbw", "rgbww", "xy"].includes(m))) {
        const hue = Math.round((a.hs_color || [0, 0])[0]);
        const row = slider("Couleur", hue, 0, 359, 1, v => call("turn_on", { hs_color: [v, 90] }), v => v + "°");
        row.querySelector("input").classList.add("hue");
        body.append(row);
      }
    }
  } else if (["switch", "input_boolean", "automation", "siren", "humidifier"].includes(d)) {
    head.append(toggle(ha, s));
  } else if (d === "fan") {
    head.append(toggle(ha, s));
    if (!compact && a.percentage != null) body.append(slider("Vitesse", a.percentage, 0, 100, a.percentage_step || 1, v => call("set_percentage", { percentage: v }), v => v + " %"));
  } else if (d === "cover") {
    head.append(h("span", { class: "group" }, btn(svgIcon("up"), () => call("open_cover"), "icon"), btn(svgIcon("stop"), () => call("stop_cover"), "icon"), btn(svgIcon("down"), () => call("close_cover"), "icon")));
    head.querySelectorAll(".icon").forEach((b, i) => b.setAttribute("aria-label", ["Ouvrir", "Arrêter", "Fermer"][i]));
    if (!compact && a.current_position != null) body.append(slider("Position", a.current_position, 0, 100, 1, v => call("set_cover_position", { position: v }), v => v + " %"));
  } else if (d === "climate") {
    const step = a.target_temp_step || 0.5, t = a.temperature;
    if (t != null) head.append(h("span", { class: "group" },
      btn("−", () => call("set_temperature", { temperature: Math.max(a.min_temp ?? 5, t - step) }), "icon"),
      h("b", { class: "target" }, `${t} °C`),
      btn("+", () => call("set_temperature", { temperature: Math.min(a.max_temp ?? 35, t + step) }), "icon")));
    if (!compact && a.hvac_modes?.length) body.append(select("Mode", s.state, a.hvac_modes, v => call("set_hvac_mode", { hvac_mode: v }), o => o === "off" ? "Arrêt" : LABELS[o] || o));
  } else if (d === "media_player") {
    head.append(h("span", { class: "group" },
      btn(svgIcon("prev"), () => call("media_previous_track"), "icon"),
      btn(svgIcon(s.state === "playing" ? "pause" : "play"), () => call("media_play_pause"), "icon"),
      btn(svgIcon("next"), () => call("media_next_track"), "icon")));
    if (!compact && a.volume_level != null) body.append(slider("Volume", Math.round(a.volume_level * 100), 0, 100, 1, v => call("volume_set", { volume_level: v / 100 }), v => v + " %"));
    if (!compact && a.source_list?.length) body.append(select("Source", a.source, a.source_list, v => call("select_source", { source: v })));
  } else if (d === "lock") {
    head.append(btn(s.state === "locked" ? "Déverrouiller" : "Verrouiller", () => call(s.state === "locked" ? "unlock" : "lock")));
  } else if (d === "scene") {
    head.append(btn("Activer", () => ha.call("scene", "turn_on", { entity_id: id })));
  } else if (d === "script") {
    head.append(btn("Lancer", () => ha.call("script", "turn_on", { entity_id: id })));
  } else if (d === "button" || d === "input_button") {
    head.append(btn("Appuyer", () => call("press")));
  } else if (d === "vacuum") {
    head.append(h("span", { class: "group" }, btn("Démarrer", () => call("start")), btn("Base", () => call("return_to_base"))));
  } else if ((d === "number" || d === "input_number") && !compact) {
    body.append(slider("Valeur", +s.state, a.min ?? 0, a.max ?? 100, a.step ?? 1, v => call("set_value", { value: v }), v => `${v}${a.unit_of_measurement ? " " + a.unit_of_measurement : ""}`));
  } else if ((d === "select" || d === "input_select") && a.options?.length) {
    body.append(select("Choix", s.state, a.options, v => call("select_option", { option: v })));
  } else if ((d === "input_text" || d === "text") && !compact) {
    const inp = h("input", { type: "text", value: s.state, "aria-label": "Texte" });
    body.append(h("div", { class: "row" }, inp, btn("Envoyer", () => call("set_value", { value: inp.value }))));
  } else if (d === "camera" && !compact) {
    const url = ha.cameraUrl(id);
    body.append(url ? h("img", { class: "cam", src: url, alt: "Image de " + ha.name(id), loading: "lazy" }) : h("p", { class: "muted" }, "Aperçu indisponible ici."));
  }
  if (onUnlink) head.append(h("button", { type: "button", class: "unlink", "aria-label": "Retirer la liaison", title: "Retirer la liaison", onclick: () => onUnlink(id) }, svgIcon("x", 18)));
  if (!body.childElementCount) body.remove();
  return card;
}
