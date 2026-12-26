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

const T = c => c + "\uFE0E"; // présentation texte, pas emoji
const ICON = {
  light: "◐", switch: T("⏻"), fan: "✣", cover: "▤", climate: "°", media_player: T("▶"), lock: "⚿", sensor: "◔",
  binary_sensor: "◉", camera: "◫", scene: "✦", script: "▷", button: "●", vacuum: "◎", select: "≡", number: "#",
  input_boolean: T("⏻"), input_number: "#", input_select: "≡", automation: T("⚙"), weather: T("☁"), person: T("☺"),
};
// pastille par domaine : un symbole texte simple, en couleur via CSS
export const iconOf = id => ICON[domainOf(id)] || "•";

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

function select(label, value, options, onchange) {
  const sel = h("select", { "aria-label": label, onchange: e => onchange(e.target.value) },
    ...options.map(o => h("option", { value: o, selected: o === value }, o)));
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
    head.append(h("span", { class: "group" }, btn("▲", () => call("open_cover"), "icon"), btn("■", () => call("stop_cover"), "icon"), btn("▼", () => call("close_cover"), "icon")));
    head.querySelectorAll(".icon").forEach((b, i) => b.setAttribute("aria-label", ["Ouvrir", "Arrêter", "Fermer"][i]));
    if (!compact && a.current_position != null) body.append(slider("Position", a.current_position, 0, 100, 1, v => call("set_cover_position", { position: v }), v => v + " %"));
  } else if (d === "climate") {
    const step = a.target_temp_step || 0.5, t = a.temperature;
    if (t != null) head.append(h("span", { class: "group" },
      btn("−", () => call("set_temperature", { temperature: Math.max(a.min_temp ?? 5, t - step) }), "icon"),
      h("b", { class: "target" }, `${t} °C`),
      btn("+", () => call("set_temperature", { temperature: Math.min(a.max_temp ?? 35, t + step) }), "icon")));
    if (!compact && a.hvac_modes?.length) body.append(select("Mode", s.state, a.hvac_modes, v => call("set_hvac_mode", { hvac_mode: v })));
  } else if (d === "media_player") {
    head.append(h("span", { class: "group" },
      btn("⏮", () => call("media_previous_track"), "icon"),
      btn(s.state === "playing" ? "⏸" : "▶", () => call("media_play_pause"), "icon"),
      btn("⏭", () => call("media_next_track"), "icon")));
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
  if (onUnlink) head.append(h("button", { type: "button", class: "unlink", "aria-label": "Retirer la liaison", title: "Retirer la liaison", onclick: () => onUnlink(id) }, "✕"));
  if (!body.childElementCount) body.remove();
  return card;
}
