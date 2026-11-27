// Lists every placeholder still waiting for Sarah, grouped by page.
// Run:  npm run placeholders          (prints to the terminal)
//       npm run placeholders -- --md  (rewrites PLACEHOLDERS.md)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('src');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const MARK = /\[(placeholder|sarah)[^\]]*\]|sarah to verify|sarah should check|sarah: /i;
const isTodo = (v) => typeof v === 'string' && MARK.test(v);
const short = (s) => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 110);

const groups = []; // { page, url, file, items: [{ where, now }] }
const add = (page, url, file, where, now) => {
  let g = groups.find((x) => x.page === page);
  if (!g) groups.push((g = { page, url, file, items: [] }));
  g.items.push({ where, now: now == null ? '(empty)' : short(String(now)) });
};

// Site name
const site = read('data/site.json');
add('Whole site', '/', 'src/data/site.json', 'siteName: pick the site name', site.siteName);

// Homepage
const home = read('data/home.json');
home.welcome.paragraphs.forEach((p, i) => isTodo(p) && add('Homepage', '/', 'src/data/home.json', `welcome.paragraphs[${i}] (your intro)`, p));
if (/placeholder/i.test(home.welcome.signoff)) add('Homepage', '/', 'src/data/home.json', 'welcome.signoff', home.welcome.signoff);

// Start Here
const sh = read('data/start-here.json');
sh.sections.forEach((s) => s.blocks.forEach((b, i) => isTodo(b.html) && add('Start Here', '/start-here', 'src/data/start-here.json', `section "${s.id}", block ${i + 1} (My take)`, b.html)));

// Race Weekend
const rw = read('data/race-weekend.json');
if (isTodo(rw.sprint.note)) add('Race Weekend', '/race-weekend', 'src/data/race-weekend.json', 'sprint.note: confirm the current sprint format, then delete the note', rw.sprint.note);

// Glossary
const g = read('data/glossary.json');
g.terms.forEach((t) => ['short', 'example', 'deeper'].forEach((k) => isTodo(t[k]) && add('Glossary', `/glossary#${t.slug}`, 'src/data/glossary.json', `${t.term}: ${k}`, t[k])));

// Circuits
const ci = read('data/circuits.json');
ci.circuits.forEach((c) => {
  const url = `/circuits/${c.slug}`;
  if (isTodo(c.lastChecked)) add(`Circuit: ${c.name}`, url, 'src/data/circuits.json', 'lastChecked: verify length and laps, then put the date', c.lastChecked);
  if (isTodo(c.research)) add(`Circuit: ${c.name}`, url, 'src/data/circuits.json', 'research: add sources', c.research);
  if (!c.sources?.length) add(`Circuit: ${c.name}`, url, 'src/data/circuits.json', 'sources: add links to your research', null);
  if (c.experience == null) add(`Circuit: ${c.name}`, url, 'src/data/circuits.json', 'experience: your first-hand experience (optional, leave null if you haven\'t been)', null);
  else if (isTodo(c.experience)) add(`Circuit: ${c.name}`, url, 'src/data/circuits.json', 'experience: your first-hand experience', c.experience);
});
const essays = path.join(root, 'content/circuits');
for (const f of fs.readdirSync(essays)) {
  const txt = fs.readFileSync(path.join(essays, f), 'utf8');
  if (/placeholder/i.test(txt)) add(`Circuit essay: ${f.replace('.md', '')}`, `/circuits/${f.replace('.md', '')}`, `src/content/circuits/${f}`, 'the whole personal essay', 'Placeholder essay with writing prompts');
}

// People
const ppl = read('data/people.json');
ppl.drivers.forEach((d) => {
  const url = `/people/${d.slug}`;
  const page = `Driver: ${d.name}`;
  if (!d.portrait) add(page, url, 'src/data/people.json', 'portrait + portraitCredit: a licensed photo (optional)', null);
  ['background', 'driving', 'sarah', 'watch'].forEach((k) => isTodo(d[k]) && add(page, url, 'src/data/people.json', k === 'sarah' ? "sarah (your personal take)" : k, d[k]));
  if (Object.values(d.stats || {}).every((v) => v === '—')) add(page, url, 'src/data/people.json', 'stats: starts / wins / podiums (optional)', null);
  if (d.number == null) add(page, url, 'src/data/people.json', 'number: car number', null);
});
ppl.teams.forEach((t) => {
  const url = `/people/teams/${t.slug}`;
  ['base', 'background', 'identity', 'sarah', 'watch'].forEach((k) => isTodo(t[k]) && add(`Team: ${t.name}`, url, 'src/data/people.json', k === 'sarah' ? "sarah (your take)" : k, t[k]));
});

// Race Notes
const notesDir = path.join(root, 'content/notes');
for (const f of fs.readdirSync(notesDir)) {
  const txt = fs.readFileSync(path.join(notesDir, f), 'utf8');
  if (/placeholder:\s*true/i.test(txt) || /\[placeholder/i.test(txt)) {
    const title = (txt.match(/title:\s*"(.*)"/) || [])[1] || f;
    add('Race Notes', '/notes', `src/content/notes/${f}`, `"${title}": rewrite or replace, then set placeholder: false`, 'Sample article');
  }
}

// The Paddock, Right Now
const w = read('data/now/weekend.json');
const nowFile = 'src/data/now/weekend.json';
if (w.verifyNote) add('The Paddock, Right Now', '/now', nowFile, 'verifyNote: check the results against the official FIA classification, then delete this note', w.verifyNote);
if (isTodo(w.scheduleNote)) add('The Paddock, Right Now', '/now', nowFile, 'session start times: check them, then delete scheduleNote', w.scheduleNote);
if (w.grid.note) add('The Paddock, Right Now', '/now', nowFile, 'grid.note: check the official starting grid', w.grid.note);
w.sessions.filter((s) => /not entered/i.test(s.summary)).forEach((s) => add('The Paddock, Right Now', '/now', nowFile, `${s.name} summary`, s.summary));
w.race.results.filter((r) => r.gap === '—').length && add('The Paddock, Right Now', '/now', nowFile, `race gaps: ${w.race.results.filter((r) => r.gap === '—').length} finishers still show "—"`, null);
w.qualifying.results.filter((r) => !r.time).length && add('The Paddock, Right Now', '/now', nowFile, `qualifying times: ${w.qualifying.results.filter((r) => !r.time).length} drivers still show "—"`, null);
if (!w.next.firstSession) add('The Paddock, Right Now', '/now', nowFile, `next.firstSession: start time of the ${w.next.name}`, null);
add('The Paddock, Right Now', '/now', nowFile, 'threeMoments: "The race in three moments" is a factual draft, so rewrite it in your voice', w.threeMoments.map((m) => m.title).join(' · '));
w.championship.battles.forEach((b) => isTodo(b.sarahNote) && add('The Paddock, Right Now', '/now', nowFile, `battle "${b.title}": Sarah's take`, b.sarahNote));
w.conversation.forEach((c) => isTodo(c.sarah) && add('The Paddock, Right Now', '/now', nowFile, `"${c.title}": Sarah's take`, c.sarah));
w.conversation.filter((c) => !c.sarah).forEach((c) => add('The Paddock, Right Now', '/now', nowFile, `"${c.title}": Sarah's take (optional)`, null));

const total = groups.reduce((n, g) => n + g.items.length, 0);

if (process.argv.includes('--md')) {
  let md = `# Placeholders to fill in\n\n${total} items across ${groups.length} pages. Regenerate this list any time with \`npm run placeholders -- --md\`; anything you've filled in disappears from it.\n\nItems marked *(optional)* can stay as they are: the page still works.\n\n`;
  for (const g of groups) {
    md += `## ${g.page}\n\nPage: \`${g.url}\` · File: \`${g.file}\`\n\n`;
    for (const it of g.items) md += `- [ ] **${it.where}**${it.now !== '(empty)' ? ` — currently: "${it.now}"` : ''}\n`;
    md += '\n';
  }
  fs.writeFileSync('PLACEHOLDERS.md', md);
  console.log(`Wrote PLACEHOLDERS.md (${total} items)`);
} else {
  for (const g of groups) {
    console.log(`\n${g.page}  (${g.url})  ${g.file}`);
    for (const it of g.items) console.log(`  - ${it.where}`);
  }
  console.log(`\n${total} items`);
}
