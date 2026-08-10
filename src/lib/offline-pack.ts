import type { AACState } from "./aac-store";

function esc(s: string) {
  return s.replace(/[&<>"']/g, (m) =>
    m === "&" ? "&amp;" : m === "<" ? "&lt;" : m === ">" ? "&gt;" : m === '"' ? "&quot;" : "&#39;",
  );
}

export function download(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** A JSON pack with only the board vocabulary (no accounts, no usage logs). */
export function vocabularyPack(state: AACState) {
  return JSON.stringify(
    {
      kind: "talktiles-offline-pack",
      version: 1,
      exportedAt: new Date().toISOString(),
      categories: state.categories,
      cards: state.cards,
      quickPhrases: state.quickPhrases,
      favorites: state.favorites,
    },
    null,
    2,
  );
}

/**
 * A single self-contained HTML file: opens with no internet, speaks with the
 * device's built-in voice, and prints as a paper board.
 */
export function offlineHtml(state: AACState): string {
  const cats = state.categories
    .map((cat) => {
      const cards = state.cards.filter((c) => c.categoryId === cat.id);
      const tiles = cards
        .map(
          (c) =>
            `<button class="tile" onclick="say('${esc(c.label).replace(/'/g, "\\'")}')"><span class="e">${esc(
              c.emoji,
            )}</span><span class="l">${esc(c.label)}</span></button>`,
        )
        .join("");
      return `<section><h2 style="background:${esc(cat.color ?? "#eee")}">${esc(cat.emoji)} ${esc(
        cat.name,
      )}</h2><div class="grid">${tiles}</div></section>`;
    })
    .join("");

  const quick = state.quickPhrases
    .map(
      (q) =>
        `<button class="chip" onclick="say('${esc(q.label).replace(/'/g, "\\'")}')">${esc(
          q.emoji,
        )} ${esc(q.label)}</button>`,
    )
    .join("");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TalkTiles offline board</title>
<style>
:root{color-scheme:light}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:#faf6ee;color:#3c3630}
header{position:sticky;top:0;background:#fff;border-bottom:1px solid #e6ded0;padding:12px 16px}
h1{font-size:18px;margin:0 0 8px}
.chips{display:flex;gap:8px;overflow:auto}
.chip{border:1px solid #e6ded0;background:#f5ecdd;border-radius:999px;padding:8px 14px;font-size:15px;cursor:pointer;white-space:nowrap}
main{padding:16px;max-width:1100px;margin:0 auto}
h2{font-size:16px;padding:8px 12px;border-radius:12px;display:inline-block}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:12px;margin-bottom:24px}
.tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;aspect-ratio:1;background:#fff;border:1px solid #e6ded0;border-radius:20px;cursor:pointer;padding:8px}
.e{font-size:40px}.l{font-size:14px;font-weight:600;text-transform:capitalize;text-align:center}
@media print{.chip,header{position:static}.tile{break-inside:avoid}}
</style></head>
<body>
<header><h1>TalkTiles — offline board</h1><div class="chips">${quick}</div></header>
<main>${cats}</main>
<script>
function say(t){try{var u=new SpeechSynthesisUtterance(t);u.rate=${state.tts.rate ?? 1};u.pitch=${state.tts.pitch ?? 1};speechSynthesis.cancel();speechSynthesis.speak(u);}catch(e){}}
</script>
</body></html>`;
}
