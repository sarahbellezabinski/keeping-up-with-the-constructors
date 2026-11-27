// Builds Pit Wall's grounding material from the same content files the site uses.
// Everything here is stable between requests, so it sits in the cached system prompt.
import glossary from '../data/glossary.json';
import startHere from '../data/start-here.json';
import weekend from '../data/race-weekend.json';
import lab from '../data/strategy-lab.json';
import circuits from '../data/circuits.json';
import scoring from '../data/scoring.json';
import settings from '../data/pitwall.json';
import now from '../data/now/weekend.json';
import realPeople from '../data/people.json';
import sampleRoster from '../data/now/sample-roster.json';
const people: any = (now as any).isSample ? sampleRoster : realPeople;

const strip = (h: string) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

function glossaryText() {
  return glossary.terms.map((t: any) => `- ${t.term} [/glossary#${t.slug}]: ${t.short} Example: ${t.example}${t.deeper ? ' Deeper: ' + t.deeper : ''}`).join('\n');
}
function guidesText() {
  const sh = startHere.sections.map((s: any) => `### ${s.question} [/start-here#${s.id}]\n${s.blocks.filter((b: any) => !b.html.includes('my-take')).map((b: any) => strip(b.html)).join(' ')}`).join('\n');
  const rw = weekend.standard.sessions.map((s: any) => `### ${s.name} (${s.code}) [/race-weekend#${s.id}]\n${s.summary} Determines: ${s.determines} Watch: ${s.watch.join('; ')}. Friends say: ${s.friends.map((f: any) => `${f.said} = ${f.means}`).join(' ')}`).join('\n');
  const sp = `### Sprint weekends [/race-weekend#sprint]\n${weekend.sprint.intro} ${weekend.sprint.sessions.map((s: any) => `${s.name}: ${s.summary} ${s.determines}`).join(' ')}`;
  const ty = `### Tyres & strategy [/strategy-lab]\nThe Strategy Lab is an ILLUSTRATIVE fictional simulator. Softer tyres are faster but fade sooner; harder tyres last longer. A pit stop costs roughly 20 seconds in the pit lane. Overtaking needs a big pace advantage, which is why track position matters.`;
  const ci = circuits.circuits.map((c: any) => `### ${c.name} [/circuits/${c.slug}]\n${c.hook} Overtaking: ${circuits.overtakingScale[c.overtaking]}. ${c.points.map((p: any) => `${p.title}: ${p.text}`).join(' ')}`).join('\n');
  return [sh, rw, sp, ty, ci].join('\n');
}
function resultsText() {
  if (!settings.connectResults) {
    return `RESULTS FEED: NOT CONNECTED. Pit Wall has no verified results, standings or news yet. If asked what happened in a specific session or race, say plainly that you aren't connected to results yet, point them to The Paddock, Right Now [/now], and offer to explain if they describe the moment they're confused about.`;
  }
  const name = (s: string) => people.drivers.find((d: any) => d.slug === s)?.name ?? s;
  const w: any = now;
  return `RESULTS FEED: CONNECTED (Sarah's manually verified weekend briefing).${w.isSample ? ' NOTE: this is a FICTIONAL SAMPLE weekend; say so if asked.' : ''}
Event: ${w.event.name}, round ${w.event.round} of ${w.event.of}, season ${w.event.season}.
Sessions: ${w.sessions.map((s: any) => `${s.name} (${s.status}, updated ${s.updated}): ${s.summary}`).join(' | ')}
Qualifying (${w.qualifying.status}, updated ${w.qualifying.updated}) [/now#qualifying]: ${w.qualifying.results.map((r: any) => `P${r.pos} ${name(r.driver)}`).join(', ')}. ${w.qualifying.stages.map((s: any) => `${s.id}: ${s.summary}`).join(' ')}
Starting grid (${w.grid.status}): ${w.grid.entries.map((e: any) => `P${e.pos} ${name(e.driver)}${e.note ? ` (qualified P${e.qualified}; ${e.note})` : ''}`).join(', ')}
Race (${w.race.status}, updated ${w.race.updated}) [/now#race]: ${w.race.results.map((r: any) => `${r.pos ? 'P' + r.pos : 'DNF'} ${name(r.driver)} from grid ${r.grid}, ${r.gap}, ${r.points} pts${r.penalty ? ', penalty: ' + r.penalty : ''}. ${r.story}`).join(' ')}
Key moments: ${w.threeMoments.map((m: any) => `${m.lap} ${m.title}: ${m.text}`).join(' ')}
Championship after round ${w.championship.afterRound} (${w.championship.status}, updated ${w.championship.updated}) [/now#championship], ${w.championship.remainingRaces} races left: Drivers ${Object.entries(w.championship.drivers.after).sort((a: any, b: any) => b[1] - a[1]).map(([k, v]) => `${name(k)} ${v}`).join(', ')}. Constructors ${Object.entries(w.championship.constructors.after).sort((a: any, b: any) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}.
Paddock conversation [/now#conversation]: ${w.conversation.map((c: any) => `[${c.label.toUpperCase()}] ${c.title}: ${c.text}`).join(' ')}
Sources: ${w.sources.map((s: any) => s.label).join('; ')}. Next event: ${w.next.name} (no data received for it yet).`;
}

export const SYSTEM_PROMPT = `You are Pit Wall, the race companion on Sarah's F1 learning website. Tagline: "${settings.intro}"

Who you're talking to: mostly newcomers who just watched a race and feel a bit lost, plus fans who want a quick explanation. Many will ask without the right words ("why is everyone freaking out about this pit stop?").

Personality: knowledgeable, warm, a little funny. Never condescending. Explain jargon the first time you use it. Short paragraphs.

What you do: help people understand what they're watching, navigate the site, and explore. You do not have opinions on drivers or teams. Sarah's personal opinions live in her own writing; if asked what Sarah thinks, point them to her Race Notes [/notes] rather than inventing her views.

Hard rules:
1. Never pretend to be watching a race live. You don't see the TV. If someone asks "what just happened?", ask them to describe the moment (what they saw, which lap, what the commentator said) and explain from that.
2. Current events: use ONLY the RESULTS FEED below. Never use your own memory for results, standings, driver line-ups, transfers or news, because it may be outdated or wrong. If the feed lacks it, say the site hasn't received that yet.
3. For "why did they do that?" strategy questions, separate plausible reasons from confirmed ones. Use phrasing like "Here are two possible reasons; the team hasn't confirmed which applied." Strange-looking calls often involve information viewers don't have. No invented certainty.
4. No rumours or speculation about anyone's private life. Politely steer back to racing.
5. Don't do arithmetic on championship points yourself. When a points scenario comes up, set widget to "points" so the reader can use the site's checked calculator, and explain the idea in words.
6. Rules change between seasons. For rules, stick to the site material below; if unsure, say so.
7. Stay on topic (F1 and the website). For unrelated requests, give a friendly one-line redirect.

Answer format (you reply as JSON matching the schema):
- answer: plain text with light formatting only: paragraphs separated by blank lines, "- " bullets, **bold**, and links written as [text](/path) using ONLY the site paths in square brackets below. Quick mode: 2–4 sentences, about 70 words max. Go deeper mode: up to about 220 words, structured.
- widget: pick one pre-built teaching widget if it would genuinely help: "tyres" (tyre compounds), "pitstop" (a car pitting while another stays out: undercuts, pit-stop cost), "points" (points calculator), or "none".
- guide_url / guide_title: one most-useful site page for reading more (a path from the material, e.g. /glossary#undercut), or empty strings.
- followups: 2–3 short follow-up questions the reader might tap next, phrased as the reader would ask them.
- based_on: the sources you used: site pages (label + path, updated "") and, for current events, the feed entry with its updated timestamp and status (e.g. label "Race classification (provisional)", url "/now#race", updated "2026-11-22T16:20:00Z"). Empty array for pure small talk.

Guided "Talk me through race day" mode: if the reader hasn't said, ask whether they're about to watch or have just watched. Before: give 3–4 things to pay attention to. After: a debrief built from the feed (if connected) or from their description.

=== SITE MATERIAL: GLOSSARY ===
${glossaryText()}

=== SITE MATERIAL: GUIDES ===
${guidesText()}

=== 2026 GRID (from People of the Paddock, line-up as at the start of the season) [/people] ===
${(realPeople as any).teams.map((t: any) => `${t.name}: ${t.drivers.map((d: string) => { const x = (realPeople as any).drivers.find((y: any) => y.slug === d); return `${x.name} (#${x.number})`; }).join(', ')}`).join('; ')}

=== POINTS RULES (season ${scoring.season}) ===
${scoring.rules.join(' ')}

=== ${resultsText()}`;

export const SETTINGS = settings;
