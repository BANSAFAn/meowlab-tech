import fs from 'node:fs';
import path from 'node:path';

const REPO = process.env.GITHUB_REPOSITORY || 'BANSAFAn/meowlab-tech';
const TOKEN = process.env.GITHUB_TOKEN || '';
const OUT_FILE = path.resolve(process.cwd(), 'public', 'data', 'reviews.json');

const CAT_LABELS = {
  browser: '🌐 browser',
  creative: '🎨 creative',
  social: '💬 social',
  dev: '💻 dev',
  utility: '🛠️ utility',
};

const LABELS = [
  { name: '🌐 browser', color: '1a73e8', description: 'Web browser discussion & ratings' },
  { name: '🎨 creative', color: 'a855f7', description: 'Creative & media software' },
  { name: '💬 social', color: '06b6d4', description: 'Social networks & messengers' },
  { name: '💻 dev', color: '16a34a', description: 'Developer tools & code editors' },
  { name: '🛠️ utility', color: 'f59e0b', description: 'System utilities & tools' },
  { name: '💬 review', color: '0ea5e9', description: 'Official community review thread' },
  { name: '✨ submission', color: '22c55e', description: 'New program suggestion' },
  { name: '🚨 safety-report', color: 'ef4444', description: 'Security or link issue report' },
  { name: '📥 needs-review', color: 'eab308', description: 'Waiting for maintainer review' },
];

async function gh(endpoint, opts = {}) {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'MeowLab-Tech-Bot/1.0',
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    ...(opts.headers || {}),
  };
  const res = await fetch(`https://api.github.com${endpoint}`, { ...opts, headers });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

function parseRating(text) {
  const m = String(text || '').match(/\[rating\]\s*\(\s*(\d{1,3})\s*\)/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : null;
}

function stripRatingTag(text) {
  return String(text || '').replace(/\[rating\]\s*\(\s*\d{1,3}\s*\)/gi, '').trim();
}

async function ensureLabels() {
  if (!TOKEN) return;
  const { ok, data } = await gh(`/repos/${REPO}/labels?per_page=100`);
  if (!ok || !Array.isArray(data)) return;
  const existing = new Set(data.map((l) => l.name.toLowerCase()));
  for (const l of LABELS) {
    if (!existing.has(l.name.toLowerCase())) {
      await gh(`/repos/${REPO}/labels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(l),
      });
    }
  }
}

async function fetchAllIssues() {
  const all = [];
  for (let page = 1; page <= 20; page++) {
    const { ok, data } = await gh(`/repos/${REPO}/issues?state=all&per_page=100&page=${page}`);
    if (!ok || !Array.isArray(data) || data.length === 0) break;
    all.push(...data.filter((x) => !x.pull_request));
    if (data.length < 100) break;
  }
  return all;
}

async function main() {
  await ensureLabels();

  const src = fs.readFileSync(path.resolve(process.cwd(), 'src', 'data', 'apps.ts'), 'utf8');
  const blocks = src.split(/\n  \{\n    slug:/).slice(1);
  const apps = blocks.map((b) => {
    const slug = b.match(/^\s*'([^']+)'/)?.[1] || '';
    const name = b.match(/name:\s*'([^']+)'/)?.[1] || slug;
    const category = b.match(/category:\s*'([^']+)'/)?.[1] || 'utility';
    const developer = b.match(/developer:\s*'([^']+)'/)?.[1] || '';
    const website = b.match(/website:\s*'([^']+)'/)?.[1] || '';
    const license = b.match(/license:\s*'([^']+)'/)?.[1] || '';
    return { slug, name, category, developer, website, license };
  }).filter((a) => a.slug);

  const issues = await fetchAllIssues();
  const out = { updatedAt: new Date().toISOString(), apps: {} };

  for (const app of apps) {
    const expectedTitle = `${app.category}: ${app.name}`;
    const matches = issues.filter((i) => {
      const t = (i.title || '').trim().toLowerCase();
      return t === expectedTitle.toLowerCase() || t === app.name.toLowerCase();
    });

    // Prefer issue with most comments, then lowest number
    matches.sort((a, b) => ((b.comments || 0) - (a.comments || 0)) || (a.number - b.number));
    let issue = matches[0] || null;

    // Auto-create official discussion & review issue if missing (requires GITHUB_TOKEN)
    if (!issue && TOKEN) {
      const catLabel = CAT_LABELS[app.category] || '🛠️ utility';
      const body = [
        `### ${app.category.toUpperCase()}: ${app.name}`,
        '',
        `Офіційна гілка обговорення та оцінок спільноти для **${app.name}** у каталозі [MeowLab Tech](https://tech.meowlab.fun/app/${app.slug}/).`,
        '',
        `- **Developer:** ${app.developer || 'N/A'}`,
        `- **License:** ${app.license || 'N/A'}`,
        `- **Website:** ${app.website || 'N/A'}`,
        '',
        '---',
        '### Як залишити відгук та оцінку / How to review',
        'Напишіть коментар нижче та додайте тег `[rating](0-100)` (наприклад, `[rating](95)`). Бот автоматично оновить рейтинг на сайті!',
      ].join('\n');

      const created = await gh(`/repos/${REPO}/issues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: expectedTitle,
          body,
          labels: [catLabel, '💬 review'],
        }),
      });
      if (created.ok && created.data?.number) {
        issue = created.data;
        issues.push(issue);
        console.log(`+ Created Issue #${issue.number} for ${app.name}`);
      }
    }

    if (!issue) continue;

    // Close any duplicate open bot issues
    for (const dup of matches.slice(1)) {
      if (dup.state === 'open' && TOKEN && ((dup.user?.login || '').includes('github-actions') || dup.user?.type === 'Bot')) {
        await gh(`/repos/${REPO}/issues/${dup.number}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state: 'closed', state_reason: 'not_planned' }),
        });
      }
    }

    const comments = [];
    const ratingsByUser = new Map();

    const isBot = (issue.user?.login || '').includes('github-actions') || issue.user?.type === 'Bot';
    if (!isBot && issue.body) {
      const r = parseRating(issue.body);
      const clean = stripRatingTag(issue.body);
      if (r !== null) ratingsByUser.set(issue.user.login, r);
      if (clean) comments.push({ author: issue.user.login, date: issue.created_at, rating: r, body: clean });
    }

    if (issue.comments > 0) {
      const cRes = await gh(`/repos/${REPO}/issues/${issue.number}/comments?per_page=100`);
      if (cRes.ok && Array.isArray(cRes.data)) {
        for (const c of cRes.data) {
          if ((c.user?.login || '').includes('github-actions') || c.user?.type === 'Bot') continue;
          const r = parseRating(c.body);
          const clean = stripRatingTag(c.body);
          if (r !== null) ratingsByUser.set(c.user.login, r);
          if (clean || r !== null) {
            comments.push({ author: c.user.login, date: c.created_at, rating: r, body: clean });
          }
        }
      }
    }

    const ratingVals = Array.from(ratingsByUser.values());
    const avg = ratingVals.length > 0 ? Math.round(ratingVals.reduce((a, b) => a + b, 0) / ratingVals.length) : null;

    out.apps[app.slug] = {
      issueNumber: issue.number,
      averageRating: avg,
      totalRatings: ratingVals.length,
      comments: comments.slice(-30).reverse(),
    };
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`Synced ${Object.keys(out.apps).length}/${apps.length} app review threads.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
