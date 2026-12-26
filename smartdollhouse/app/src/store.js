// Liaisons maison ↔ Home Assistant.
// Gardées dans Home Assistant (données utilisateur du frontend, donc partagées entre tes appareils),
// avec une copie dans ce navigateur au cas où HA ne répond pas.
//   rooms:   { chambre: "area_id", couloir: "area_id" }
//   objects: { lamp: ["light.chambre_plafond", ...], ... }

const KEY = "smartdollhouse";
const LOCAL = "sdh.links";

const empty = () => ({ version: 1, rooms: {}, objects: {} });

function clean(d) {
  const out = empty();
  if (d && typeof d === "object") {
    for (const [k, v] of Object.entries(d.rooms || {})) if (typeof v === "string" && v) out.rooms[k] = v;
    for (const [k, v] of Object.entries(d.objects || {})) {
      const list = (Array.isArray(v) ? v : []).filter(x => typeof x === "string" && /^[a-z_]+\.[\w-]+$/.test(x));
      if (list.length) out.objects[k] = [...new Set(list)];
    }
  }
  return out;
}

export class LinkStore {
  constructor(client) {
    this.client = client;
    this.data = empty();
    this.listeners = [];
    this.saveTimer = null;
  }
  onChange(fn) { this.listeners.push(fn); }
  changed() { this.listeners.forEach(fn => fn()); this.scheduleSave(); }

  async load() {
    let d = await this.client.getUserData(KEY);
    if (!d && !this.client.demo) {
      try { d = JSON.parse(localStorage.getItem(LOCAL)); } catch {}
    }
    this.data = clean(d);
    this.listeners.forEach(fn => fn());
  }
  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(async () => {
      if (!this.client.demo) try { localStorage.setItem(LOCAL, JSON.stringify(this.data)); } catch {}
      this.savedToHA = await this.client.setUserData(KEY, this.data);
    }, 400);
  }

  areaOfRoom(room) { return this.data.rooms[room] || null; }
  setRoomArea(room, areaId) {
    if (areaId) this.data.rooms[room] = areaId; else delete this.data.rooms[room];
    this.changed();
  }
  entitiesOf(obj) { return this.data.objects[obj] || []; }
  link(obj, entityId) {
    const list = this.entitiesOf(obj);
    if (!list.includes(entityId)) this.data.objects[obj] = [...list, entityId];
    this.changed();
  }
  unlink(obj, entityId) {
    const list = this.entitiesOf(obj).filter(e => e !== entityId);
    if (list.length) this.data.objects[obj] = list; else delete this.data.objects[obj];
    this.changed();
  }
  objectOfEntity(entityId) {
    return Object.keys(this.data.objects).find(o => this.data.objects[o].includes(entityId)) || null;
  }
  roomOfArea(areaId) {
    return Object.keys(this.data.rooms).find(r => this.data.rooms[r] === areaId) || null;
  }
  exportJSON() { return JSON.stringify(this.data, null, 2); }
  importJSON(text) { this.data = clean(JSON.parse(text)); this.changed(); }
}
