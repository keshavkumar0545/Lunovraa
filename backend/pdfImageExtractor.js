import fs from "fs";
import zlib from "zlib";

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePngRgb({ width, height, idatData, alreadyFiltered }) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type 2 = RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  let compressed = idatData;
  if (!alreadyFiltered) {
    const stride = width * 3;
    const raw = Buffer.alloc((stride + 1) * height);
    for (let y = 0; y < height; y++) {
      raw[y * (stride + 1)] = 0;
      idatData.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
    }
    compressed = zlib.deflateSync(raw);
  }

  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function decodeAscii85(buf) {
  const out = [];
  let tuple = [];
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b === 0x7e && buf[i + 1] === 0x3e) break;
    if (b <= 32) continue;
    if (b === 0x7a && tuple.length === 0) {
      out.push(0, 0, 0, 0);
      continue;
    }
    if (b < 33 || b > 117) continue;
    tuple.push(b - 33);
    if (tuple.length === 5) {
      let val = 0;
      for (const d of tuple) val = val * 85 + d;
      out.push((val >>> 24) & 0xff, (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff);
      tuple = [];
    }
  }
  if (tuple.length > 0) {
    const count = tuple.length;
    while (tuple.length < 5) tuple.push(84);
    let val = 0;
    for (const d of tuple) val = val * 85 + d;
    const bytes = [(val >>> 24) & 0xff, (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff];
    for (let j = 0; j < count - 1; j++) out.push(bytes[j]);
  }
  return Buffer.from(out);
}

/**
 * Pages 134-142 store full A4 page rasters (1072x1516) with a "Reference Image 1"
 * caption in y=65..79 and large white bottom padding below y=1056. Crop to the
 * product area cleanly so storefront cards render full-bleed product photos.
 */
function trimReferenceSheetRgb(raw, width, height) {
  if (width !== 1072 || height !== 1516) return { raw, width, height };

  const startY = 90;
  let minY = height;
  let maxY = -1;
  let minX = width;
  let maxX = -1;

  for (let y = startY; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 3;
      if (raw[idx] < 245 || raw[idx + 1] < 245 || raw[idx + 2] < 245) {
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }

  if (maxY <= minY || maxX <= minX) return { raw, width, height };

  const pad = 16;
  const cropTop = Math.max(startY, minY - pad);
  const cropBottom = Math.min(height - 1, maxY + pad);
  const cropLeft = Math.max(0, minX - pad);
  const cropRight = Math.min(width - 1, maxX + pad);

  const newW = cropRight - cropLeft + 1;
  const newH = cropBottom - cropTop + 1;
  const out = Buffer.alloc(newW * newH * 3);

  for (let y = 0; y < newH; y++) {
    const srcStart = ((cropTop + y) * width + cropLeft) * 3;
    raw.copy(out, y * newW * 3, srcStart, srcStart + newW * 3);
  }
  return { raw: out, width: newW, height: newH };
}

function parsePdfObjects(pdfPath) {
  const buf = fs.readFileSync(pdfPath);
  const text = buf.toString("latin1");
  const objects = new Map();
  let pos = 0;
  const objHeaderRe = /(\d+)\s+(\d+)\s+obj\b/g;

  while (true) {
    objHeaderRe.lastIndex = pos;
    const m = objHeaderRe.exec(text);
    if (!m) break;
    const id = Number(m[1]);
    const start = m.index + m[0].length;
    const dictStart = text.indexOf("<<", start);
    const firstEndobj = text.indexOf("endobj", start);
    const streamIdx = text.indexOf("stream", start);

    if (streamIdx !== -1 && streamIdx < firstEndobj && (dictStart === -1 || streamIdx > dictStart)) {
      const headerPart = text.slice(start, streamIdx);
      const lenMatch = headerPart.match(/\/Length\s+(\d+)\b/);
      let streamStart = streamIdx + 6;
      if (buf[streamStart] === 0x0d && buf[streamStart + 1] === 0x0a) streamStart += 2;
      else if (buf[streamStart] === 0x0a || buf[streamStart] === 0x0d) streamStart += 1;

      const streamEnd = lenMatch ? streamStart + Number(lenMatch[1]) : text.indexOf("endstream", streamStart);
      const afterEndObj = text.indexOf("endobj", streamEnd);
      objects.set(id, { id, dict: headerPart, stream: buf.subarray(streamStart, streamEnd) });
      pos = afterEndObj + 6;
    } else {
      objects.set(id, { id, dict: text.slice(start, firstEndobj), stream: null });
      pos = firstEndobj + 6;
    }
  }

  return objects;
}

function getRefs(str, key) {
  const idx = str.indexOf(key);
  if (idx === -1) return [];
  const after = str.slice(idx + key.length);
  const arrMatch = after.match(/^\s*\[([^\]]*)\]/);
  if (arrMatch) return [...arrMatch[1].matchAll(/(\d+)\s+\d+\s+R/g)].map((m) => Number(m[1]));
  const refMatch = after.match(/^\s*(\d+)\s+\d+\s+R/);
  return refMatch ? [Number(refMatch[1])] : [];
}

function extractSubDict(objects, dictStr, key) {
  const idx = dictStr.indexOf(key);
  if (idx === -1) return null;
  let i = idx + key.length;
  while (i < dictStr.length && /\s/.test(dictStr[i])) i++;
  if (dictStr.slice(i, i + 2) === "<<") {
    let depth = 0;
    const start = i;
    while (i < dictStr.length) {
      if (dictStr[i] === "<" && dictStr[i + 1] === "<") {
        depth++;
        i += 2;
      } else if (dictStr[i] === ">" && dictStr[i + 1] === ">") {
        depth--;
        i += 2;
        if (depth === 0) return dictStr.slice(start, i);
      } else {
        i++;
      }
    }
  } else {
    const ref = dictStr.slice(i).match(/^(\d+)\s+\d+\s+R/);
    if (ref) return objects.get(Number(ref[1]))?.dict || null;
  }
  return null;
}

function decodeImageObject(obj) {
  const width = Number(obj.dict.match(/\/Width\s+(\d+)/)[1]);
  const height = Number(obj.dict.match(/\/Height\s+(\d+)/)[1]);
  const filters = [...obj.dict.matchAll(/\/(ASCII85Decode|DCTDecode|FlateDecode)\b/g)].map((m) => m[1]);

  let data = obj.stream;
  if (filters.includes("ASCII85Decode")) data = decodeAscii85(data);

  if (filters.includes("DCTDecode")) {
    return { ext: "jpg", mime: "image/jpeg", buffer: data, width, height };
  }

  if (filters.includes("FlateDecode")) {
    const hasPredictor = /\/Predictor\s+1[0-5]\b/.test(obj.dict);
    if (hasPredictor) {
      return {
        ext: "png",
        mime: "image/png",
        buffer: encodePngRgb({ width, height, idatData: data, alreadyFiltered: true }),
        width,
        height,
      };
    }
    const inflated = zlib.inflateSync(data);
    const trimmed = trimReferenceSheetRgb(inflated, width, height);
    return {
      ext: "png",
      mime: "image/png",
      buffer: encodePngRgb({
        width: trimmed.width,
        height: trimmed.height,
        idatData: trimmed.raw,
        alreadyFiltered: false,
      }),
      width: trimmed.width,
      height: trimmed.height,
    };
  }

  throw new Error(`Unsupported PDF image filter on object ${obj.id}: ${obj.dict}`);
}

/**
 * Extracts the primary product image (skipping transparency SMasks) for every
 * requested 1-based page number from LUNOVRA_Master_Catalog.pdf.
 */
export function extractPdfImagesByPage(pdfPath, pageNumbers) {
  const objects = parsePdfObjects(pdfPath);

  let catalogId = null;
  for (const [id, obj] of objects) {
    if (/\/Type\s*\/Catalog\b/.test(obj.dict)) {
      catalogId = id;
      break;
    }
  }
  if (!catalogId) throw new Error("PDF Catalog root object not found.");

  const pages = [];
  (function collect(nodeId) {
    const obj = objects.get(nodeId);
    if (/\/Type\s*\/Pages\b/.test(obj.dict)) {
      for (const kid of getRefs(obj.dict, "/Kids")) collect(kid);
    } else if (/\/Type\s*\/Page\b/.test(obj.dict)) {
      pages.push(obj);
    }
  })(getRefs(objects.get(catalogId).dict, "/Pages")[0]);

  const result = new Map();
  for (const pageNum of pageNumbers) {
    const pageObj = pages[pageNum - 1];
    if (!pageObj) throw new Error(`PDF page ${pageNum} does not exist (total pages: ${pages.length}).`);

    const resDict = extractSubDict(objects, pageObj.dict, "/Resources") || "";
    const xobjDict = extractSubDict(objects, resDict, "/XObject") || "";
    const refs = [...xobjDict.matchAll(/\/([^\s/<>\[\]]+)\s+(\d+)\s+\d+\s+R/g)].map((m) => Number(m[2]));
    const imgObjs = refs.map((id) => objects.get(id)).filter((o) => o && /\/Subtype\s*\/Image\b/.test(o.dict));
    const smaskIds = new Set(
      imgObjs
        .map((o) => o.dict.match(/\/SMask\s+(\d+)/)?.[1])
        .filter(Boolean)
        .map(Number)
    );
    const mainImgs = imgObjs.filter((o) => !smaskIds.has(o.id));
    if (mainImgs.length === 0) {
      throw new Error(`No primary product image found on PDF page ${pageNum}.`);
    }

    result.set(
      pageNum,
      mainImgs.map((imgObj) => decodeImageObject(imgObj))
    );
  }

  return { totalPages: pages.length, imagesByPage: result };
}