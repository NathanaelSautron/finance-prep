/* ============================================================
   finance-prep · shared/js/wasi.js
   Exécute un programme WebAssembly/WASI (C ou C++ compilé par
   Clang) : sortie standard et sortie d'erreur seulement, ni
   fichiers ni réseau. Partagé par la page et par npm run check.
   ============================================================ */

const EBADF = 8;
const ENOSYS = 52;
const ESPIPE = 70;
const MAX_OUT = 200000; // caractères conservés : une boucle bavarde ne remplit pas la mémoire

class ExitSignal extends Error {
  constructor(code) { super(`exit ${code}`); this.code = code; }
}

/** Lance `_start`. Renvoie { code, out } ; `trap` contient le message si le programme s'est arrêté brutalement. */
export async function runWasm(bytes) {
  let memory;
  let out = "";
  const decoders = { 1: new TextDecoder(), 2: new TextDecoder() };
  const view = () => new DataView(memory.buffer);
  const impl = {
    args_sizes_get: (n, size) => { view().setUint32(n, 0, true); view().setUint32(size, 0, true); return 0; },
    args_get: () => 0,
    environ_sizes_get: (n, size) => { view().setUint32(n, 0, true); view().setUint32(size, 0, true); return 0; },
    environ_get: () => 0,
    clock_time_get: (id, precision, ptr) => { view().setBigUint64(ptr, BigInt(Math.round(performance.now() * 1e6)), true); return 0; },
    random_get: (ptr, len) => { crypto.getRandomValues(new Uint8Array(memory.buffer, ptr, len)); return 0; },
    fd_close: () => 0,
    fd_seek: () => ESPIPE,
    fd_prestat_get: () => EBADF,
    fd_prestat_dir_name: () => EBADF,
    fd_read: (fd, iovs, n, nread) => { view().setUint32(nread, 0, true); return 0; },
    fd_fdstat_get: (fd, ptr) => {
      const v = view();
      v.setUint8(ptr, 2); // périphérique caractère
      v.setUint16(ptr + 2, 0, true);
      v.setBigUint64(ptr + 8, 0xffffffffffffffffn, true);
      v.setBigUint64(ptr + 16, 0n, true);
      return 0;
    },
    fd_write: (fd, iovs, n, nwritten) => {
      const v = view();
      let total = 0;
      for (let i = 0; i < n; i++) {
        const ptr = v.getUint32(iovs + 8 * i, true);
        const len = v.getUint32(iovs + 8 * i + 4, true);
        if (out.length < MAX_OUT) out += (decoders[fd] || decoders[1]).decode(new Uint8Array(memory.buffer, ptr, len).slice(), { stream: true });
        total += len;
      }
      v.setUint32(nwritten, total, true);
      return 0;
    },
    proc_exit: code => { throw new ExitSignal(code); }
  };
  const wasi = new Proxy(impl, { get: (o, k) => o[k] || (() => ENOSYS) });
  const { instance } = await WebAssembly.instantiate(bytes, { wasi_snapshot_preview1: wasi });
  memory = instance.exports.memory;
  try {
    instance.exports._start();
    return { code: 0, out };
  } catch (err) {
    if (err instanceof ExitSignal) return { code: err.code, out };
    return { code: 1, out, trap: String(err.message || err) };
  }
}
