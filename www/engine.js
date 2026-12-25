// Moteur NoGpt : tout se passe sur l'appareil, aucun envoi réseau.
// Il repère des habitudes d'écriture fréquentes chez les IA. Ce n'est pas une preuve d'origine.
(function (root) {
  "use strict";
  // [motif, remplacement, type]. Un remplacement « » supprime ; null = à revoir à la main.
  const RULES = [
    // Formules creuses en tête de phrase : on supprime, la phrase tient sans elles
    ["(?:il est|il reste) (?:également |aussi )?(?:important|essentiel|crucial|intéressant|primordial) de (?:noter|souligner|rappeler|préciser|mentionner) que ", "", "formule"],
    ["il convient (?:également |aussi )?de (?:noter|souligner|rappeler|préciser) que ", "", "formule"],
    ["force est de constater que ", "", "formule"],
    ["il va sans dire que ", "", "formule"],
    ["n['’]oublions pas que ", "", "formule"],
    ["(?:it is|it['’]s) (?:important|worth|crucial) (?:to note|noting|to remember) that ", "", "formule"],
    // Connecteurs scolaires
    ["en conclusion, ", "", "connecteur"], ["en somme, ", "", "connecteur"], ["en résumé, ", "", "connecteur"],
    ["de surcroît, ", "", "connecteur"], ["par ailleurs, ", "", "connecteur"], ["de plus, ", "", "connecteur"],
    ["en outre, ", "", "connecteur"], ["en effet, ", "", "connecteur"], ["ainsi, ", "", "connecteur"],
    ["en fin de compte, ", "", "connecteur"], ["fondamentalement, ", "", "connecteur"],
    ["néanmoins, ", "mais ", "connecteur"], ["toutefois, ", "mais ", "connecteur"], ["cependant, ", "mais ", "connecteur"],
    ["furthermore, ", "", "connecteur"], ["moreover, ", "", "connecteur"], ["additionally, ", "", "connecteur"],
    ["in conclusion, ", "", "connecteur"], ["ultimately, ", "", "connecteur"],
    // Vocabulaire gonflé
    ["joue(nt)? un rôle (?:crucial|essentiel|clé|central|majeur|fondamental|déterminant) dans ", "compte$1 beaucoup dans ", "cliché"],
    ["plays? a (?:crucial|vital|key|pivotal|significant) role in ", "matters for ", "cliché"],
    ["dans le but de ", "pour ", "lourdeur"], ["afin de ", "pour ", "lourdeur"], ["in order to ", "to ", "lourdeur"],
    ["au sein (?:de la |de l['’]|du |des )", null, "lourdeur"],
    ["de manière significative", "nettement", "lourdeur"], ["de manière (?:efficace|optimale)", "bien", "lourdeur"],
    ["un large éventail de ", "beaucoup de ", "cliché"], ["une multitude de ", "beaucoup de ", "cliché"],
    ["à l['’]ère (?:du |de la |de l['’])(?:numérique|digital|intelligence artificielle)", "aujourd'hui", "cliché"],
    ["dans un monde (?:en constante évolution|de plus en plus [\\p{L}]+)", null, "cliché"],
    ["véritable(?:s)? (?:levier|catalyseur|atout|révolution|tremplin|défi)s?", null, "cliché"],
    ["non seulement [^.!?\\n]{3,120}? mais (?:aussi|également|encore)", null, "construction"],
    ["not (?:only|just) [^.!?\\n]{3,120}? but (?:also )?", null, "construction"],
    ["que ce soit [^.!?\\n]{3,80}? ou ", null, "construction"],
    ["d['’]une part|d['’]autre part", null, "construction"],
    ["(?:delve into|tapestry|testament to|ever-evolving|seamless(?:ly)?|game-changer)", null, "cliché"],
    ["(?:n['’]hésitez pas à|j['’]espère que cela (?:vous )?aide|en tant qu['’](?:ia|intelligence artificielle|modèle de langage)|as an ai(?: language model)?)", null, "trace directe"]
  ].map(([src, rep, type]) => ({ re: new RegExp("(?<![\\p{L}])(?:" + src + ")", "giu"), src, rep, type }));

  const sentences = t => (t.match(/[^.!?…\n]+[.!?…]*/g) || []).map(s => s.trim()).filter(s => /\p{L}{2}/u.test(s));
  const words = t => t.toLowerCase().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || [];
  const clamp = v => Math.min(1, Math.max(0, v));

  function findings(text) {
    const out = [];
    for (const r of RULES) {
      r.re.lastIndex = 0;
      for (const m of text.matchAll(r.re)) {
        let rep = r.rep;
        if (rep !== null) rep = rep.replace("$1", m[1] || "");
        // « … que A, et que B » : supprimer le début casserait la phrase
        const rest = text.slice(m.index + m[0].length).split(/[.!?…\n]/)[0];
        if (r.type === "formule" && /(?:et|ou|mais) qu(?:e |['’])|(?:and|or) that /i.test(rest)) rep = null;
        out.push({ start: m.index, end: m.index + m[0].length, text: m[0], type: r.type, replacement: rep });
      }
    }
    out.sort((a, b) => a.start - b.start || b.end - a.end);
    let last = 0;
    return out.filter(f => f.start >= last && (last = f.end));
  }

  function analyze(text) {
    const w = words(text), s = sentences(text);
    if (w.length < 60) return { ok: false, words: w.length };
    const found = findings(text);
    const len = s.map(x => words(x).length).filter(Boolean);
    const mean = len.reduce((a, b) => a + b, 0) / len.length;
    const cv = Math.sqrt(len.reduce((a, b) => a + (b - mean) ** 2, 0) / len.length) / mean;
    const starts = s.filter(x => /^(?:[\p{L}'’]+ ){0,3}[\p{L}'’]+, /u.test(x)).length / s.length;
    const density = found.length / w.length * 100;
    const direct = found.some(f => f.type === "trace directe");
    const markdown = (text.match(/^\s*(?:#{1,4} |[-*•] \*\*|\*\*[^*]+\*\*)/gm) || []).length;
    const parts = {
      formulas: clamp(density / 3),
      rhythm: len.length < 5 ? 0 : clamp((0.55 - cv) / 0.35),
      openings: clamp((starts - 0.15) / 0.45),
      layout: clamp(markdown / 4)
    };
    let score = 0.5 * parts.formulas + 0.25 * parts.rhythm + 0.15 * parts.openings + 0.1 * parts.layout;
    if (direct) score = Math.max(score, 0.8);
    return {
      ok: true, words: w.length, sentences: s.length, findings: found, parts, cv, score,
      level: score >= 0.45 ? "fort" : score >= 0.22 ? "moyen" : "faible",
      reliable: w.length >= 150
    };
  }

  // Applique les corrections sûres. Rien n'est inventé : on supprime ou on simplifie.
  function clean(text) {
    let t = text.replace(/[\u200b\u2060\ufeff]/g, "")
      .replace(/^\s*#{1,6}\s+/gm, "").replace(/\*\*([^*\n]+)\*\*/g, "$1");
    let count = 0, before;
    do {                      // « De plus, il est important de noter que… » : deux passes
      before = t;
      const list = findings(t).filter(f => f.replacement !== null).reverse();
      for (const f of list) {
        const upper = /^\p{Lu}/u.test(f.text);
        const head = t.slice(0, f.start), rest = t.slice(f.end);
        let joined = f.replacement + rest;
        if (upper) joined = joined.charAt(0).toUpperCase() + joined.slice(1);
        t = head + joined;
        count++;
      }
    } while (t !== before);
    return { text: t, count, remaining: findings(t).length };
  }

  const api = { analyze, clean, findings, sentences, words };
  if (typeof module !== "undefined") module.exports = api; else root.NoGpt = api;
})(typeof self !== "undefined" ? self : this);
