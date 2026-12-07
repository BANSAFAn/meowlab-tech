import fs from 'node:fs';
import path from 'node:path';

const REPO = process.env.GITHUB_REPOSITORY || 'BANSAFAn/meowlab-tech';
const TOKEN = process.env.GITHUB_TOKEN || '';
const OUT_FILE = path.resolve(process.cwd(), 'public', 'data', 'reviews.json');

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

async function fetchAllOpenIssues() {
  const all = [];
  for (let page = 1; page <= 15; page++) {
    const { ok, data } = await gh(`/repos/${REPO}/issues?state=open&per_page=100&page=${page}`);
    if (!ok || !Array.isArray(data) || data.length === 0) break;
    all.push(...data.filter((x) => !x.pull_request));
    if (data.length < 100) break;
  }
  return all;
}

async function main() {
  await ensureLabels();

  // Extract slugs + names from src/data/apps.ts
  const src = fs.readFileSync(path.resolve(process.cwd(), 'src', 'data', 'apps.ts'), 'utf8');
  const appMatches = [...src.matchAll(/slug:\s*'([^']+)'[\s\S]*?name:\s*'([^']+)'[\s\S]*?category:\s*'([^']+)'/g)];
  const apps = appMatches.map((m) => ({ slug: m[1], name: m[2], category: m[3] }));

  const issues = await fetchAllOpenIssues();
  const out = { updatedAt: new Date().toISOString(), apps: {} };

  for (const app of apps) {
    const expected = `${app.category}: ${app.name}`.toLowerCase();
    const issue = issues.find((i) => {
      const t = (i.title || '').trim().toLowerCase();
      return t === expected || t === app.name.toLowerCase();
    });
    if (!issue) continue;

    const comments = [];
    const ratingsByUser = new Map();

    // Parse issue body if submitted by a non-bot user
    const isBot = (issue.user?.login || '').includes('github-actions') || issue.user?.type === 'Bot';
    if (!isBot && issue.body) {
      const r = parseRating(issue.body);
      const clean = stripRatingTag(issue.body);
      if (r !== null) ratingsByUser.set(issue.user.login, r);
      if (clean) {
        comments.push({ author: issue.user.login, date: issue.created_at, rating: r, body: clean });
      }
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
  console.log(`Synced reviews for ${Object.keys(out.apps).length} apps.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
