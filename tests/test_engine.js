const test = require("node:test"), assert = require("node:assert/strict"), zlib = require("node:zlib");
const E = require("../www/engine.js"), I = require("../www/image.js"), S = require("./samples.json");

test("texte court : pas de score inventé", () => assert.equal(E.analyze("Bonjour à tous.").ok, false));
test("les textes pleins de clichés ressortent, pas les classiques", () => {
  for (const t of S.ai_cliche) assert.notEqual(E.analyze(t).level, "faible");
  for (const t of S.human) assert.notEqual((E.analyze(t).level || ""), "fort");
});
test("nettoyage : majuscules, enchaînements, idempotence", () => {
  const r = E.clean("De plus, il est important de noter que le train part. Toutefois, il pleut afin de nuire.");
  assert.equal(r.text, "Le train part. Mais il pleut pour nuire.");
  assert.equal(E.clean(r.text).text, r.text);
  assert.equal(E.clean("Ces outils jouent un rôle clé dans la ville.").text, "Ces outils comptent beaucoup dans la ville.");
});
test("le nettoyage ne touche pas un texte normal", () => {
  for (const t of [...S.human, ...S.ai_plain]) assert.equal(E.clean(t).text, t);
});
test("« que A, et que B » est laissé à la main", () => {
  const t = "Il est essentiel de rappeler que le train part, et que le quai ferme.";
  assert.equal(E.clean(t).text, t); assert.equal(E.findings(t)[0].replacement, null);
});
test("ne coupe pas au milieu d'un mot", () => assert.equal(E.findings("La fin ainsi, demain, plusieurs afin.").filter(f => /afin/.test(f.text)).length, 0));

const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), b.length + 4); return o; };
const png = (...extra) => { const h = Buffer.alloc(13); h.writeUInt32BE(1, 0); h.writeUInt32BE(1, 4); h[8] = 8; h[9] = 2; return new Uint8Array(Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", h), ...extra, chunk("IDAT", zlib.deflateSync(Buffer.alloc(4))), chunk("IEND", Buffer.alloc(0))])); };

test("image : marques lues dans les métadonnées", () => {
  assert.deepEqual(I.inspect(png()), { ai: false, marks: [] });
  assert.equal(I.inspect(png(chunk("tEXt", Buffer.from("parameters\0a cat, Steps: 20")))).ai, true);
  assert.equal(I.inspect(png(chunk("caBX", Buffer.from("jumb c2pa")))).marks.length, 1);
});
test("image : la mention IA survit à l'export", () => {
  const out = I.tagAi(png());
  assert.equal(I.inspect(out).ai, true);
  const b = Buffer.from(out), n = b.readUInt32BE(33);
  assert.equal(b.readUInt32BE(33 + 8 + n), zlib.crc32(b.subarray(37, 37 + 4 + n)));
});
test("image : une dominante jaune est neutralisée", () => {
  const px = new Uint8ClampedArray(400 * 4); for (let i = 0; i < px.length; i += 4) px.set([200, 185, 150, 255], i);
  const c = I.cast(px), o = I.correct(px, c.gains, 1);
  assert.ok(c.warm > .1); assert.ok(Math.max(o[0], o[1], o[2]) - Math.min(o[0], o[1], o[2]) <= 4);
});
