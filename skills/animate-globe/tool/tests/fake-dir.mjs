// Dev-only: an in-memory stand-in for the parts of FileSystemDirectoryHandle that template storage uses.
// Also evaluated inside the browser for the Task 8 checks, so it uses no Node APIs.
const notFound = name => Object.assign(new Error('"' + name + '" was not found.'), { name: 'NotFoundError' });

class FakeFile {
  constructor(name, data, type) { this.kind = 'file'; this.name = name; this.data = data; this.type = type || ''; }
  async getFile() {
    const d = this.data, type = this.type;
    // A real handle gives a File, which is a Blob: use one wherever Blob exists (browsers, Node 18+).
    if (typeof Blob === 'function') return Object.assign(new Blob([d], { type: type }), { name: this.name });
    return {
      type: type,
      size: typeof d === 'string' ? d.length : d.byteLength,
      text: async () => (typeof d === 'string' ? d : new TextDecoder().decode(d)),
      arrayBuffer: async () => (typeof d === 'string' ? new TextEncoder().encode(d).buffer : d)
    };
  }
  async createWritable() {
    const parts = [], self = this;
    return {
      async write(x) { parts.push(x); },
      async close() {
        if (parts.length === 1 && typeof parts[0] === 'string') { self.data = parts[0]; return; }
        const bufs = await Promise.all(parts.map(async p => (typeof p === 'string' ? new TextEncoder().encode(p) : p && p.arrayBuffer ? new Uint8Array(await p.arrayBuffer()) : new Uint8Array(p))));
        const out = new Uint8Array(bufs.reduce((n, b) => n + b.length, 0));
        let o = 0;
        for (const b of bufs) { out.set(b, o); o += b.length; }
        self.data = out.buffer;
      }
    };
  }
}

export class FakeDir {
  constructor(name) { this.kind = 'directory'; this.name = name || 'animated.globe'; this.entries = new Map(); }
  async getDirectoryHandle(name, o) {
    let e = this.entries.get(name);
    if (!e) { if (!(o && o.create)) throw notFound(name); e = new FakeDir(name); this.entries.set(name, e); }
    if (e.kind !== 'directory') throw Object.assign(new Error(name + ' is a file'), { name: 'TypeMismatchError' });
    return e;
  }
  async getFileHandle(name, o) {
    let e = this.entries.get(name);
    if (!e) { if (!(o && o.create)) throw notFound(name); e = new FakeFile(name, ''); this.entries.set(name, e); }
    if (e.kind !== 'file') throw Object.assign(new Error(name + ' is a folder'), { name: 'TypeMismatchError' });
    return e;
  }
  async removeEntry(name, o) {
    const e = this.entries.get(name);
    if (!e) throw notFound(name);
    if (e.kind === 'directory' && e.entries.size && !(o && o.recursive)) throw Object.assign(new Error('not empty'), { name: 'InvalidModificationError' });
    this.entries.delete(name);
  }
  async *values() { for (const e of this.entries.values()) yield e; }
  async queryPermission() { return 'granted'; }
  async requestPermission() { return 'granted'; }

  // test helpers: paths like 'templates/x/x.config.json'
  walk(path, create) {
    const parts = path.split('/'), file = parts.pop();
    let d = this;
    for (const p of parts) {
      let e = d.entries.get(p);
      if (!e) { if (!create) return null; e = new FakeDir(p); d.entries.set(p, e); }
      d = e;
    }
    return { dir: d, file: file };
  }
  has(path) { const w = this.walk(path, false); return !!(w && w.dir.entries.get(w.file)); }
  put(path, text) { const w = this.walk(path, true); w.dir.entries.set(w.file, new FakeFile(w.file, text)); }
  read(path) { const w = this.walk(path, false), e = w && w.dir.entries.get(w.file); return e ? e.data : null; }
}
