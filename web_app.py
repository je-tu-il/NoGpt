# -*- coding: utf-8 -*-
"""
NoGpt - Serveur Web Local Léger (Zero Dependency)
Permet d'analyser du texte en direct dans une interface soignée.
"""

import http.server
import json
import os
import sys
import webbrowser
from nogpt_analyzer import NoGptAnalyzer

PORT = 8088
analyzer = NoGptAnalyzer()

HTML_PAGE = """<!DOCTYPE html>
<html lang="fr" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NoGpt — Analyseur Stylométrique & Détecteur IA</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Outfit', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          }
        }
      }
    };
  </script>
<style>
  .text-analysis h1 { font-size: clamp(1.5rem, 4vw, 2.2rem); letter-spacing: -.045em; }
  .text-analysis #textInput { min-height: 12rem; resize: vertical; font-size: 1rem; line-height: 1.6; }
  .text-analysis :where(button, textarea, a):focus-visible { outline: 2px solid #fdbbd0; outline-offset: 3px; }
  .text-analysis button { min-height: 44px; }
</style>
</head>
<body class="text-analysis bg-slate-950 text-slate-100 min-h-screen flex flex-col font-sans">
  <header class="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-50">
    <div class="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center shadow-lg shadow-rose-500/20 text-xl font-extrabold text-white">
          🛡️
        </div>
        <div>
          <h1 class="text-xl font-bold tracking-tight text-white">No<span class="text-rose-400">Gpt</span></h1>
          <p class="text-xs text-slate-400">Détecteur Stylométrique & Authentificateur de Texte</p>
        </div>
      </div>
      <span class="text-xs font-mono px-3 py-1 bg-slate-800 rounded-full border border-slate-700 text-slate-300">
        Heuristique Pure (Zero API Externe)
      </span>
    </div>
  </header>

  <main class="max-w-5xl mx-auto px-4 py-8 flex-1 w-full space-y-6">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      <!-- Input Panel -->
      <div class="lg:col-span-7 flex flex-col space-y-3">
        <label for="textInput" class="text-sm font-semibold text-slate-300 flex items-center justify-between">
          <span>Texte à analyser</span>
          <span id="charCount" class="text-xs text-slate-500 font-mono">0 mot</span>
        </label>
        <textarea id="textInput" rows="12" placeholder="Collez votre paragraphe ou texte ici pour mesurer la variance de rythme (burstiness), la diversité de vocabulaire et détecter les tics d'écriture d'IA..." class="w-full bg-slate-900/80 border border-slate-800 rounded-2xl p-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 font-sans text-sm resize-none transition"></textarea>
        
        <div class="flex items-center gap-3">
          <button id="analyzeBtn" class="flex-1 py-3 px-6 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 font-bold text-sm text-white shadow-lg shadow-rose-600/25 transition flex items-center justify-center gap-2">
            <span>Lancer l'Analyse</span>
            <span>⚡</span>
          </button>
          <button id="clearBtn" class="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition">
            Effacer
          </button>
        </div>
      </div>

      <!-- Result Panel -->
      <div class="lg:col-span-5 flex flex-col space-y-4">
        <div class="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between flex-1 space-y-6">
          
          <div>
            <div class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Verdict Global</div>
            <div id="verdictBadge" role="status" class="text-lg font-extrabold text-slate-400">En attente d'un texte...</div>
          </div>

          <!-- Gauges -->
          <div class="space-y-4">
            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span class="text-emerald-400">Authenticité Humaine</span>
                <span id="humanScore" class="font-mono text-emerald-400">--%</span>
              </div>
              <div class="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                <div id="humanBar" class="h-full bg-emerald-500 rounded-full transition-all duration-500" style="width: 0%"></div>
              </div>
            </div>

            <div>
              <div class="flex justify-between text-xs font-semibold mb-1">
                <span class="text-rose-400">Probabilité Génération IA</span>
                <span id="aiScore" class="font-mono text-rose-400">--%</span>
              </div>
              <div class="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                <div id="aiBar" class="h-full bg-rose-500 rounded-full transition-all duration-500" style="width: 0%"></div>
              </div>
            </div>
          </div>

          <!-- Detailed Metrics -->
          <div class="grid grid-cols-2 gap-3 pt-4 border-t border-slate-800 text-xs">
            <div class="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
              <div class="text-slate-500 text-[10px] uppercase font-bold">Burstiness (Rythme)</div>
              <div id="burstinessVal" class="text-sm font-bold text-white font-mono mt-0.5">--</div>
            </div>
            <div class="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
              <div class="text-slate-500 text-[10px] uppercase font-bold">Diversité Lexicale</div>
              <div id="diversityVal" class="text-sm font-bold text-white font-mono mt-0.5">--</div>
            </div>
          </div>

          <!-- Recommendations -->
          <div id="recommendationsBox" class="space-y-2 text-xs hidden">
            <div class="font-bold text-slate-300">Conseils d'Humanisation :</div>
            <ul id="recommendationsList" class="space-y-1 text-slate-400 list-disc list-inside"></ul>
          </div>

        </div>
      </div>

    </div>
  </main>

  <script>
    const textInput = document.getElementById('textInput');
    const charCount = document.getElementById('charCount');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const clearBtn = document.getElementById('clearBtn');

    textInput.addEventListener('input', () => {
      const words = textInput.value.trim().split(/\\s+/).filter(Boolean);
      charCount.textContent = `${words.length} mot(s)`;
    });

    clearBtn.addEventListener('click', () => {
      textInput.value = '';
      charCount.textContent = '0 mot';
    });

    analyzeBtn.addEventListener('click', async () => {
      const text = textInput.value.trim();
      if (!text) return alert('Veuillez saisir du texte.');

      analyzeBtn.disabled = true;
      analyzeBtn.innerHTML = '<span>Analyse en cours...</span>';

      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text })
        });
        const data = await res.json();

        // Update UI
        document.getElementById('humanScore').textContent = data.human_authenticity_score + '%';
        document.getElementById('humanBar').style.width = data.human_authenticity_score + '%';

        document.getElementById('aiScore').textContent = data.ai_probability + '%';
        document.getElementById('aiBar').style.width = data.ai_probability + '%';

        const badge = document.getElementById('verdictBadge');
        badge.textContent = data.verdict;
        if (data.human_authenticity_score >= 70) {
          badge.className = 'text-lg font-extrabold text-emerald-400';
        } else if (data.human_authenticity_score >= 45) {
          badge.className = 'text-lg font-extrabold text-amber-400';
        } else {
          badge.className = 'text-lg font-extrabold text-rose-400';
        }

        document.getElementById('burstinessVal').textContent = data.metrics.burstiness_index;
        document.getElementById('diversityVal').textContent = Math.round(data.metrics.lexical_diversity_ttr * 100) + '%';

        const recBox = document.getElementById('recommendationsBox');
        const recList = document.getElementById('recommendationsList');
        recList.innerHTML = '';
        if (data.recommendations && data.recommendations.length > 0) {
          recBox.classList.remove('hidden');
          data.recommendations.forEach(r => {
            const li = document.createElement('li');
            li.textContent = r;
            recList.appendChild(li);
          });
        } else {
          recBox.classList.add('hidden');
        }

      } catch (err) {
        alert('Erreur lors de l\\'analyse : ' + err.message);
      } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = '<span>Lancer l\\'Analyse</span><span>⚡</span>';
      }
    });
  </script>
</body>
</html>
"""

class NoGptHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(HTML_PAGE.encode("utf-8"))

    def do_POST(self):
        if self.path == "/api/analyze":
            content_length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(content_length).decode("utf-8")
            try:
                data = json.loads(body)
                text = data.get("text", "")
                result = analyzer.analyze(text)
                self.send_response(200)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.end_headers()
                self.wfile.write(json.dumps(result, ensure_ascii=False).encode("utf-8"))
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(json.dumps({"error": str(e)}).encode("utf-8"))
        else:
            self.send_response(404)
            self.end_headers()

def main():
    print("=" * 60)
    print(" 🛡️ NoGpt - Serveur d'Analyse Stylométrique Actif")
    print("=" * 60)
    print(f" URL d'accès : http://localhost:{PORT}")
    print(" Ctrl+C pour arrêter le serveur.")
    print("=" * 60)
    try:
        webbrowser.open(f"http://localhost:{PORT}")
    except Exception:
        pass

    server = http.server.HTTPServer(("0.0.0.0", PORT), NoGptHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nArrêt de NoGpt.")

if __name__ == "__main__":
    main()
