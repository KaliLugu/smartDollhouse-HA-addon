// Home Assistant fictif pour le mode démo : mêmes méthodes que HAClient, états simulés en mémoire.
// Les liaisons faites en démo sont gardées dans ce navigateur uniquement.

const AREAS = [
  { id: "chambre", name: "Chambre" },
  { id: "couloir", name: "Couloir étage" },
  { id: "salon", name: "Salon" },
  { id: "cuisine", name: "Cuisine" },
];

const now = () => new Date().toISOString();
const st = (entity_id, state, attributes, area) => ({ entity_id, state, attributes, area, last_changed: now() });

function seed() {
  return [
    st("light.chambre_plafond", "on", { friendly_name: "Plafonnier chambre", brightness: 180, color_temp_kelvin: 3200, min_color_temp_kelvin: 2200, max_color_temp_kelvin: 6500, supported_color_modes: ["color_temp"] }, "chambre"),
    st("light.bureau_led", "off", { friendly_name: "Bandeau LED bureau", brightness: 0, hs_color: [210, 80], supported_color_modes: ["hs"] }, "chambre"),
    st("switch.prise_pc", "on", { friendly_name: "Prise PC gaming" }, "chambre"),
    st("sensor.prise_pc_puissance", "212", { friendly_name: "Puissance PC gaming", unit_of_measurement: "W", device_class: "power" }, "chambre"),
    st("switch.prise_imprimante_3d", "on", { friendly_name: "Prise imprimante 3D" }, "chambre"),
    st("sensor.centauri_progression", "64", { friendly_name: "Impression 3D, progression", unit_of_measurement: "%" }, "chambre"),
    st("switch.station_soudure", "off", { friendly_name: "Prise station de soudage" }, "chambre"),
    st("button.pc_wake_on_lan", "unknown", { friendly_name: "Allumer le PC (Wake-on-LAN)" }, "chambre"),
    st("media_player.ecran_pc", "playing", { friendly_name: "Lecteur PC", media_title: "Lo-fi beats", volume_level: 0.35, is_volume_muted: false, source: "Spotify", source_list: ["Spotify", "YouTube", "VLC"] }, "chambre"),
    st("climate.radiateur_chambre", "heat", { friendly_name: "Radiateur chambre", current_temperature: 19.4, temperature: 20.5, min_temp: 7, max_temp: 28, target_temp_step: 0.5, hvac_modes: ["off", "heat", "auto"] }, "chambre"),
    st("sensor.chambre_temperature", "19.4", { friendly_name: "Température chambre", unit_of_measurement: "°C", device_class: "temperature" }, "chambre"),
    st("sensor.chambre_humidite", "48", { friendly_name: "Humidité chambre", unit_of_measurement: "%", device_class: "humidity" }, "chambre"),
    st("binary_sensor.fenetre_chambre", "off", { friendly_name: "Porte-fenêtre chambre", device_class: "door" }, "chambre"),
    st("cover.volet_chambre", "open", { friendly_name: "Volet chambre", current_position: 100, supported_features: 15 }, "chambre"),
    st("camera.atelier", "idle", { friendly_name: "Caméra atelier" }, "chambre"),
    st("light.couloir", "off", { friendly_name: "Suspension couloir", brightness: 0, supported_color_modes: ["brightness"] }, "couloir"),
    st("binary_sensor.couloir_presence", "off", { friendly_name: "Présence couloir", device_class: "motion" }, "couloir"),
    st("light.salon", "on", { friendly_name: "Lampadaire salon", brightness: 120, supported_color_modes: ["brightness"] }, "salon"),
    st("fan.salon", "off", { friendly_name: "Ventilateur salon", percentage: 0, percentage_step: 25 }, "salon"),
    st("lock.porte_entree", "locked", { friendly_name: "Serrure entrée" }, "salon"),
    st("vacuum.robot", "docked", { friendly_name: "Robot aspirateur" }, "salon"),
    st("select.cuisine_mode_hotte", "Normal", { friendly_name: "Mode hotte", options: ["Éco", "Normal", "Boost"] }, "cuisine"),
    st("number.cuisine_minuteur", "10", { friendly_name: "Minuteur four", min: 0, max: 60, step: 1, unit_of_measurement: "min" }, "cuisine"),
    st("scene.soiree", "unknown", { friendly_name: "Scène soirée" }, null),
    st("script.tout_eteindre", "off", { friendly_name: "Tout éteindre" }, null),
    st("sensor.conso_maison", "1840", { friendly_name: "Consommation maison", unit_of_measurement: "W", device_class: "power" }, null),
    st("weather.maison", "cloudy", { friendly_name: "Météo", temperature: 6, temperature_unit: "°C" }, null),
  ];
}

export class MockClient {
  constructor() {
    this.hassUrl = "";
    this.states = new Map();
    this.areas = AREAS;
    this.entityReg = new Map();
    this.listeners = { states: [], status: [], registry: [] };
    this.status = "idle";
    this.demo = true;
  }
  on(ev, fn) { this.listeners[ev].push(fn); }
  emit(ev, arg) { this.listeners[ev].forEach(fn => fn(arg)); }
  async connect() {
    for (const s of seed()) {
      const { area, ...state } = s;
      this.states.set(s.entity_id, state);
      this.entityReg.set(s.entity_id, { entity_id: s.entity_id, area_id: area });
    }
    this.status = "connected";
    this.emit("status", { status: "connected", detail: "démo" });
    this.emit("registry");
    this.emit("states", [...this.states.keys()]);
    // un peu de vie : la consommation du PC et la progression d'impression bougent
    setInterval(() => {
      const p = this.states.get("sensor.prise_pc_puissance");
      if (this.states.get("switch.prise_pc").state === "on") this.patch(p.entity_id, String(180 + Math.round(Math.random() * 80)));
      const pr = this.states.get("sensor.centauri_progression");
      if (+pr.state < 100) this.patch(pr.entity_id, String(+pr.state + 1));
    }, 4000);
  }
  patch(id, state, attrs) {
    const s = this.states.get(id);
    this.states.set(id, { ...s, state: state ?? s.state, attributes: { ...s.attributes, ...attrs }, last_changed: now() });
    this.emit("states", [id]);
  }
  areaOf(id) { return this.entityReg.get(id)?.area_id || null; }
  hidden() { return false; }
  name(id) { return this.states.get(id)?.attributes?.friendly_name || id; }
  cameraUrl() { return null; }
  async getUserData() { try { return JSON.parse(localStorage.getItem("sdh.demoLinks")); } catch { return null; } }
  async setUserData(key, value) { try { localStorage.setItem("sdh.demoLinks", JSON.stringify(value)); } catch {} return true; }

  async call(domain, service, data = {}) {
    const ids = [].concat(data.entity_id || []);
    for (const id of ids) {
      const s = this.states.get(id); if (!s) continue;
      const d = id.split(".")[0];
      const on = ["turn_on", "open_cover", "unlock", "start", "media_play"].includes(service);
      if (service === "toggle") this.patch(id, s.state === "on" ? "off" : "on");
      else if (d === "light" && service === "turn_on") {
        const a = {};
        if (data.brightness != null) a.brightness = data.brightness;
        else if (s.attributes.brightness === 0 || s.attributes.brightness == null) a.brightness = 200;
        if (data.color_temp_kelvin != null) a.color_temp_kelvin = data.color_temp_kelvin;
        if (data.hs_color) a.hs_color = data.hs_color;
        this.patch(id, "on", a);
      } else if (d === "light" && service === "turn_off") this.patch(id, "off");
      else if (["switch", "fan", "input_boolean", "automation"].includes(d) && ["turn_on", "turn_off"].includes(service)) this.patch(id, on ? "on" : "off");
      else if (d === "fan" && service === "set_percentage") this.patch(id, data.percentage > 0 ? "on" : "off", { percentage: data.percentage });
      else if (d === "cover") {
        if (service === "set_cover_position") this.patch(id, data.position > 0 ? "open" : "closed", { current_position: data.position });
        else if (service === "open_cover") this.patch(id, "open", { current_position: 100 });
        else if (service === "close_cover") this.patch(id, "closed", { current_position: 0 });
      } else if (d === "climate") {
        if (service === "set_temperature") this.patch(id, null, { temperature: data.temperature });
        if (service === "set_hvac_mode") this.patch(id, data.hvac_mode);
      } else if (d === "media_player") {
        const map = { media_play: "playing", media_pause: "paused", media_play_pause: s.state === "playing" ? "paused" : "playing", turn_off: "off", turn_on: "idle" };
        if (map[service]) this.patch(id, map[service]);
        if (service === "volume_set") this.patch(id, null, { volume_level: data.volume_level });
        if (service === "volume_mute") this.patch(id, null, { is_volume_muted: data.is_volume_muted });
        if (service === "select_source") this.patch(id, null, { source: data.source });
      } else if (d === "lock") this.patch(id, service === "lock" ? "locked" : "unlocked");
      else if (d === "vacuum") this.patch(id, { start: "cleaning", pause: "paused", return_to_base: "returning" }[service] || s.state);
      else if (["select", "input_select"].includes(d)) this.patch(id, data.option);
      else if (["number", "input_number"].includes(d)) this.patch(id, String(data.value));
      else if (["button", "input_button", "scene"].includes(d)) this.patch(id, now());
      else if (d === "script") { this.patch(id, "on"); setTimeout(() => this.patch(id, "off"), 1200); }
    }
  }
}
