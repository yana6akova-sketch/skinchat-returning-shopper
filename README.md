# Skin.Chat: the returning shopper

Test assignment for the Senior Product Designer role at Haut.AI. Iana Shestakova, December 2026.

**Live:** https://skin-chat-returning-shopper.vercel.app. Best opened on a phone.

A shopper did a skin analysis in Skin.Chat on a brand’s website 3 weeks ago and bought 2 of the 3 products. The check-in reaches them a week later, at week 4, when skin has renewed once. This prototype shows why and how they come back, what the chat already knows, and how they see their progress, including when nothing changed or the scores got worse.

## What’s here

| Path | What it is |
|---|---|
| `site/` | Everything that is deployed: the overview page, the prototype, the two documents, the prompts and the UI kit |
| `site/prototype.html` | The clickable prototype. Answers and scores are scripted, no real AI |
| `site/rationale.html`, `site/rationale.pdf` | One page of rationale |
| `site/working-with-claude.html`, `site/working-with-claude.pdf` | Half a page on how I worked with Claude |
| `site/prompts.html`, `site/prompts.pdf` | Attachment: my main prompts, grouped by topic |
| `site/ui-kit/` | The UI kit taken from Skin.Chat: colours, type and logos, and the photos used in each scenario |
| `research/` | Shopper psychology: why better skin matters to her and why she comes back. The reasons, what the studies say and what it changed in the design; the full report with 37 studies. The report PDF is also on the site: research.pdf |

## Run it locally

Plain HTML, CSS and JavaScript, no build step.

```
cd site
python3 -m http.server 8093
```

Then open http://localhost:8093.

## Trying the branches

- The answer to “How does your skin feel?” picks the result: Calmer → Better, About the same → Steady, Tight or stinging → Worse.
- “Upload photo” shows the light check.
- The round icons left of the phone start from WhatsApp or Gmail.
- The calendar button in the chat header opens the 12-week plan. A worse result, a reaction or a photo that disagrees with how the skin feels changes it, and the chat says so.
- The face button next to it opens the full analysis: a before/after slider and the scores for each check-in date.
- URL options: `?entry=wa|mail`, `?outcome=better|steady|worse` (with Calmer, `worse` shows “photo looks worse, skin feels fine”), `?photo=issue`, `?fast=1`.

## Code

| File | What it does |
|---|---|
| `site/app.js` | The screens and chat flows: entry points, check-in, progress, next step, plan |
| `site/data.js` | The brand, products, scores, dates and the 12-week plan |
| `site/art.js` | Icons and the face photos with the zones of each metric |
| `site/styles.css` | The Skin.Chat look, the same for every brand; the brand layer changes only the accent colours |
| `site/doc.css` | The documents, on screen and printed on A4. The PDFs are printed from these pages in Chrome |
| `site/assets/` | Photos, logos, icons, fonts and the iPhone frame |

The example brand is Pascaud, a real Haut.AI client, used as an example and not made with Pascaud. The portraits are AI-generated images of one woman, one photo per result, aligned by the eyes so the zones fit each of them.
