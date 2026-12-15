import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Marked } from 'marked';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const EMOJI_MAP = {
  ':heavy_dollar_sign:': '💲',
  ':triangular_flag_on_post:': '🚩',
  ':free:': '🆓',
  ':o2:': '🅾️',
  ':heart:': '❤️',
};

function replaceEmojis(markdown) {
  let result = markdown;
  for (const [shortcode, emoji] of Object.entries(EMOJI_MAP)) {
    result = result.replaceAll(shortcode, emoji);
  }
  return result;
}

function githubSlug(text) {
  return text
    .replace(/<[^>]*>/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
}

function createMarkdownRenderer() {
  const slugCounts = new Map();
  const renderer = {
    heading({ tokens, depth }) {
      const html = this.parser.parseInline(tokens);
      const plainText = tokens.map((t) => t.raw || t.text || '').join('');
      let slug = githubSlug(plainText);
      if (slug) {
        const count = slugCounts.get(slug) || 0;
        slugCounts.set(slug, count + 1);
        if (count > 0) {
          slug = `${slug}-${count}`;
        }
      }
      const idAttr = slug ? ` id="${slug}"` : '';
      return `<h${depth}${idAttr}>${html}</h${depth}>\n`;
    },
  };

  return new Marked({ gfm: true, breaks: false }, { renderer });
}

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderDocument(filePath, title, activeTab) {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const withEmojis = replaceEmojis(raw);
  const markedInstance = createMarkdownRenderer();
  const bodyHtml = markedInstance.parse(withEmojis);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="A curated list of game development resources including assets, engines, tools, design, and tutorials." />
  <style>
    :root {
      color-scheme: light;
      --fg: #1f2328;
      --fg-muted: #656d76;
      --bg: #ffffff;
      --bg-subtle: #f6f8fa;
      --border: #d0d7de;
      --link: #0969da;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 16px 64px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
      font-size: 16px;
      line-height: 1.6;
      color: var(--fg);
      background: var(--bg);
    }
    .container {
      max-width: 960px;
      margin: 0 auto;
      border: 1px solid var(--border);
      border-radius: 6px;
      background: var(--bg);
      overflow: hidden;
    }
    .repo-header {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 12px 24px;
      background: var(--bg-subtle);
      border-bottom: 1px solid var(--border);
      font-size: 14px;
    }
    .repo-header a {
      color: var(--fg-muted);
      text-decoration: none;
      font-weight: 600;
      padding: 4px 8px;
      border-radius: 6px;
    }
    .repo-header a.active {
      color: var(--fg);
      background: var(--bg);
      border: 1px solid var(--border);
    }
    .markdown-body {
      padding: 32px;
      word-wrap: break-word;
    }
    .markdown-body h1,
    .markdown-body h2,
    .markdown-body h3 {
      margin-top: 24px;
      margin-bottom: 16px;
      font-weight: 600;
      line-height: 1.25;
      padding-bottom: 0.3em;
      border-bottom: 1px solid #eaeef2;
    }
    .markdown-body h1:first-child {
      margin-top: 0;
      border-bottom: none;
    }
    .markdown-body h3 {
      border-bottom: none;
      font-size: 1.25em;
    }
    .markdown-body a {
      color: var(--link);
      text-decoration: none;
    }
    .markdown-body a:hover {
      text-decoration: underline;
    }
    .markdown-body ul {
      padding-left: 2em;
      margin-top: 0;
      margin-bottom: 16px;
    }
    .markdown-body li {
      margin-top: 0.25em;
    }
    .markdown-body hr {
      height: 0.25em;
      padding: 0;
      margin: 24px 0;
      background-color: var(--border);
      border: 0;
    }
    .markdown-body img {
      max-width: 100%;
      vertical-align: middle;
    }
    @media (max-width: 640px) {
      body { padding: 8px; }
      .markdown-body { padding: 20px 16px; }
    }
  </style>
</head>
<body>
  <main class="container">
    <nav class="repo-header" aria-label="Documentation">
      <a href="/" class="${activeTab === 'readme' ? 'active' : ''}">README.md</a>
      <a href="/contributing" class="${activeTab === 'contributing' ? 'active' : ''}">CONTRIBUTING.md</a>
    </nav>
    <article class="markdown-body">
      ${bodyHtml}
    </article>
  </main>
</body>
</html>`;
}

app.use('/img', express.static(path.join(__dirname, 'img')));

app.get('/', (_req, res) => {
  res.type('html').send(renderDocument(path.join(__dirname, 'README.md'), 'GameDev Resources', 'readme'));
});

app.get('/contributing', (_req, res) => {
  res.type('html').send(renderDocument(path.join(__dirname, 'CONTRIBUTING.md'), 'Contributing - GameDev Resources', 'contributing'));
});

app.listen(PORT, HOST, () => {
  console.log(`GameDev Resources server listening on http://${HOST}:${PORT}`);
});
