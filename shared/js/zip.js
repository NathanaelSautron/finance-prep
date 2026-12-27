/* ============================================================
   finance-prep · shared/js/zip.js
   Fabrique une archive .zip dans le navigateur, sans compression.
   Le dossier téléchargé contient ainsi exactement les fichiers du
   dépôt : aucune archive à tenir à jour.
   ============================================================ */

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Champs d'un en-tête : [valeur, taille en octets], petit-boutiste. */
function header(fields) {
  const view = new DataView(new ArrayBuffer(fields.reduce((n, [, size]) => n + size, 0)));
  let pos = 0;
  for (const [value, size] of fields) {
    if (size === 4) view.setUint32(pos, value, true);
    else view.setUint16(pos, value, true);
    pos += size;
  }
  return new Uint8Array(view.buffer);
}

const UTF8 = 0x0800;
const DATE_1980 = 0x21; // 1er janvier 1980 : la même entrée donne toujours la même archive

/** `files` : { "dossier/nom.py": "texte" }. Renvoie un Blob. */
export function makeZip(files) {
  const enc = new TextEncoder();
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const path = enc.encode(name);
    const data = enc.encode(text);
    const common = [[20, 2], [UTF8, 2], [0, 2], [0, 2], [DATE_1980, 2], [crc32(data), 4], [data.length, 4], [data.length, 4], [path.length, 2], [0, 2]];
    parts.push(header([[0x04034b50, 4], ...common]), path, data);
    directory.push(header([[0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]), path);
    offset += 30 + path.length + data.length;
  }
  const size = directory.reduce((n, p) => n + p.length, 0);
  const count = directory.length / 2;
  const end = header([[0x06054b50, 4], [0, 2], [0, 2], [count, 2], [count, 2], [size, 4], [offset, 4], [0, 2]]);
  return new Blob([...parts, ...directory, end], { type: "application/zip" });
}
