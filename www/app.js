"use strict";
const $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

for (const name of ["text", "image"]) $("tab-" + name).onclick = () => {
  for (const n of ["text", "image"]) {
    $("page-" + n).hidden = n !== name;
    $("tab-" + n).setAttribute("aria-selected", n === name);
  }
};

// ── Texte ──
const box = $("text");
let previous = null, timer = 0;

function paint(list) {
  let html = "", at = 0;
  for (const f of list) {
    html += esc(box.value.slice(at, f.start)) + `<mark${f.replacement === null ? ' class="hand"' : ""}>${esc(f.text)}</mark>`;
    at = f.end;
  }
  $("marks").innerHTML = html + esc(box.value.slice(at)) + "\n";
  $("marks").scrollTop = box.scrollTop;
}

function refresh() {
  $("undo").hidden = previous === null;
  $("paste").hidden = previous !== null;      // quatre boutons ne tiennent pas sur un téléphone
  const text = box.value, list = NoGpt.findings(text), r = NoGpt.analyze(text);
  paint(list);
  const auto = list.filter(f => f.replacement !== null).length, hand = list.length - auto;
  $("fix").disabled = !auto;
  $("fix").textContent = auto ? `Nettoyer (${auto})` : "Nettoyer";
  $("copy").disabled = !text.trim();
  $("result").hidden = !text.trim();
  if (!r.ok) {
    $("level").textContent = "Texte trop court";
    $("why").textContent = `${r.words} mots sur 60 nécessaires.`;
    return;
  }
  $("level").textContent = { fort: "Beaucoup de tics d'IA", moyen: "Quelques tics d'IA", faible: "Peu de tics d'IA" }[r.level];
  const why = [];
  if (hand) why.push(`${hand} passage${hand > 1 ? "s" : ""} à reformuler vous-même (en rouge)`);
  if (r.parts.rhythm > .5) why.push("phrases de longueur trop régulière");
  if (r.parts.openings > .5) why.push("trop de phrases commencent par un connecteur");
  if (r.parts.layout > .5) why.push("mise en forme typique d'un chatbot");
  if (!r.reliable) why.push("peu fiable sous 150 mots");
  const s = why.join(", ");
  $("why").textContent = s ? s[0].toUpperCase() + s.slice(1) + "." : `${r.words} mots.`;
}

box.addEventListener("input", () => { previous = null; paint([]); clearTimeout(timer); timer = setTimeout(refresh, 180); });
box.addEventListener("scroll", () => { $("marks").scrollTop = box.scrollTop; });
$("fix").onclick = () => { previous = box.value; box.value = NoGpt.clean(box.value).text; refresh(); };
$("undo").onclick = () => { box.value = previous; previous = null; refresh(); };
$("paste").onclick = async () => {
  try { box.value = await navigator.clipboard.readText(); previous = null; refresh(); }
  catch { box.focus(); }     // refusé : l'utilisateur colle lui-même
};
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText(box.value); } catch { box.select(); document.execCommand("copy"); }
  $("copy").textContent = "Copié"; setTimeout(() => { $("copy").textContent = "Copier"; }, 1400);
};

// ── Image ──
let img = null;
async function load(file) {
  if (!file) return;
  let bmp;
  try { bmp = await createImageBitmap(file); }
  catch { $("image-ui").hidden = true; $("canvas").hidden = true; $("drop").querySelector("span").textContent = "Format non lu, choisir une autre image"; return; }
  const info = NoGptImage.inspect(new Uint8Array(await file.arrayBuffer()));
  const k = Math.min(1, 4096 / Math.max(bmp.width, bmp.height)), c = $("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  img = { ctx, data, ai: info.ai, name: file.name.replace(/\.[^.]+$/, ""), cast: NoGptImage.cast(data.data) };
  $("origin").textContent = info.marks.length ? info.marks.join(" · ") : "Aucune marque d'IA dans le fichier";
  $("drop").querySelector("span").textContent = "Changer d'image";
  $("strength").value = Math.abs(img.cast.warm) > .06 ? 80 : 0;
  c.hidden = $("image-ui").hidden = false;
  tint();
}
function tint() {
  const d = img.data;
  img.ctx.putImageData(new ImageData(NoGptImage.correct(d.data, img.cast.gains, $("strength").value / 100), d.width, d.height), 0, 0);
}
$("file").onchange = e => load(e.target.files[0]);
$("strength").oninput = () => requestAnimationFrame(tint);
for (const t of ["dragover", "dragleave", "drop"]) $("drop").addEventListener(t, e => {
  e.preventDefault(); $("drop").classList.toggle("over", t === "dragover");
  if (t === "drop") load(e.dataTransfer.files[0]);
});
$("save").onclick = () => $("canvas").toBlob(async blob => {
  let bytes = new Uint8Array(await blob.arrayBuffer());
  if (img.ai) bytes = NoGptImage.tagAi(bytes);
  const native = window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins;
  if (native) {              // app mobile : fichier temporaire puis feuille de partage
    let bin = ""; for (let i = 0; i < bytes.length; i += 8190) bin += String.fromCharCode(...bytes.subarray(i, i + 8190));
    const { uri } = await native.Filesystem.writeFile({ path: img.name + "-corrigee.png", data: btoa(bin), directory: "CACHE" });
    try { await native.Share.share({ files: [uri] }); } catch { /* partage annulé */ }
    return;
  }
  const file = new File([bytes], img.name + "-corrigee.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer:coarse)").matches) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}, "image/png");

if ("serviceWorker" in navigator && !window.Capacitor && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
refresh();
