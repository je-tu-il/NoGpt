// Images : lecture des marques d'origine et correction de la dominante de couleur.
(function (root) {
  "use strict";
  const latin = b => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; };

  // Ne lit que les métadonnées : pour PNG, les blocs hors pixels ; pour JPEG, les segments avant l'image.
  function metadata(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), parts = [];
    if (v.byteLength > 8 && v.getUint32(0) === 0x89504e47) {
      for (let p = 8; p + 12 <= bytes.length;) {
        const n = v.getUint32(p), type = latin(bytes.subarray(p + 4, p + 8));
        if (!["IDAT", "IHDR", "PLTE", "iCCP"].includes(type)) parts.push(type + ":" + latin(bytes.subarray(p + 8, Math.min(p + 8 + n, bytes.length))));
        p += 12 + n;
      }
    } else if (v.byteLength > 4 && v.getUint16(0) === 0xffd8) {
      for (let p = 2; p + 4 <= bytes.length && bytes[p] === 0xff && bytes[p + 1] !== 0xda;) {
        const n = v.getUint16(p + 2);
        if (n < 2) break;
        parts.push("APP" + (bytes[p + 1] - 0xe0) + ":" + latin(bytes.subarray(p + 4, p + 2 + n)));
        p += 2 + n;
      }
    } else if (latin(bytes.subarray(0, 4)) === "RIFF") {
      for (let p = 12; p + 8 <= bytes.length;) {
        const type = latin(bytes.subarray(p, p + 4)), n = v.getUint32(p + 4, true);
        if (!["VP8 ", "VP8L", "ALPH", "ANMF"].includes(type)) parts.push(type + ":" + latin(bytes.subarray(p + 8, Math.min(p + 8 + n, bytes.length))));
        p += 8 + n + (n & 1);
      }
    }
    return parts.join("\n");
  }

  function inspect(bytes) {
    const m = metadata(bytes), marks = [];
    let ai = false;
    const add = (label, isAi) => { marks.push(label); ai = ai || isAi; };
    if (/compositeWithTrainedAlgorithmicMedia/.test(m)) add("Déclarée retouchée avec une IA", true);
    else if (/trainedAlgorithmicMedia/.test(m)) add("Déclarée générée par IA", true);
    if (/c2pa/i.test(m) || /^caBX:/m.test(m)) add("Certificat d'origine C2PA", false);
    if (/tEXt:parameters\0|iTXt:parameters\0|Negative prompt:/.test(m)) add("Réglages Stable Diffusion", true);
    if (/tEXt:(?:workflow|prompt)\0/.test(m)) add("Projet ComfyUI", true);
    const tool = m.match(/DALL[·.-]?E|Midjourney|Adobe Firefly|Stable Diffusion|gpt-image|Imagen|NovelAI/i);
    if (tool) add("Outil cité : " + tool[0], true);
    return { ai, marks };
  }

  // Dominante mesurée sur les tons moyens peu saturés, puis compensée canal par canal.
  function cast(px) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < px.length; i += 16) {
      const R = px[i], G = px[i + 1], B = px[i + 2], hi = Math.max(R, G, B), lo = Math.min(R, G, B);
      if (hi < 50 || lo > 250 || (hi - lo) / hi > 0.35 || px[i + 3] < 128) continue;
      r += R; g += G; b += B; n++;
    }
    if (n < 50) return { gains: [1, 1, 1], warm: 0 };
    const avg = (r + g + b) / 3;
    const k = x => Math.min(1.3, Math.max(0.77, avg / x));
    return { gains: [k(r), k(g), k(b)], warm: (r - b) / avg };
  }

  function correct(px, gains, strength) {
    const k = gains.map(g => 1 + (g - 1) * strength), out = new Uint8ClampedArray(px);
    for (let i = 0; i < px.length; i += 4) for (let c = 0; c < 3; c++) out[i + c] = px[i + c] * k[c];
    return out;
  }

  function crc32(b) {
    let c = ~0;
    for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; }
    return ~c >>> 0;
  }

  // Le navigateur efface les métadonnées à l'export : on y remet la mention « IA » si elle existait.
  function tagAi(png) {
    const ns = "http://cv.iptc.org/newscodes/digitalsourcetype/compositeWithTrainedAlgorithmicMedia";
    const body = new TextEncoder().encode("iTXtXML:com.adobe.xmp\0\0\0\0\0" +
      '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" Iptc4xmpExt:DigitalSourceType="' + ns + '"/></rdf:RDF></x:xmpmeta>');
    const chunk = new Uint8Array(body.length + 8), v = new DataView(chunk.buffer);
    v.setUint32(0, body.length - 4); chunk.set(body, 4); v.setUint32(body.length + 4, crc32(body));
    const at = 33, out = new Uint8Array(png.length + chunk.length);   // juste après IHDR
    out.set(png.subarray(0, at)); out.set(chunk, at); out.set(png.subarray(at), at + chunk.length);
    return out;
  }

  const api = { inspect, cast, correct, tagAi, metadata };
  if (typeof module !== "undefined") module.exports = api; else root.NoGptImage = api;
})(typeof self !== "undefined" ? self : this);
