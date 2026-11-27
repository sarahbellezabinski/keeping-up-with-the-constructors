// A deliberately simple, deterministic race model for the Strategy Lab.
// It's built to show trade-offs (tyre deg vs pit loss vs track position), not to predict anything real.

export type Compound = 'soft' | 'medium' | 'hard';
export type Stint = [Compound, number]; // [compound, lap the stint starts on (0 = race start)]
export type Tyre = { label: string; color: string; pace: number; deg: number; cliff: number; cliffDeg: number; warmup: number };
export type RaceCfg = { laps: number; baseLap: number; fuelPerLap: number; pitLoss: number; followGap: number; dirtyAir: number; overtakeDelta: number; gridGap: number };
export type CarCfg = { id: string; name: string; short: string; color: string; pace: number; grid: number; player?: boolean; strategy?: Stint[] };

export type LapRecord = {
  cum: number;        // cumulative race time at end of this lap
  lapTime: number;    // time for this lap (incl. pit loss / traffic)
  pos: number;        // position at end of lap (1-based)
  tyre: Compound;     // tyre used during this lap
  age: number;        // tyre age during this lap
  pitted: boolean;    // pitted at the end of this lap (in-lap)
  held: number;       // seconds lost to being stuck behind someone this lap
  passed: string[];   // cars overtaken on track this lap
};
export type CarResult = { car: CarCfg; laps: LapRecord[]; startCum: number; stints: Stint[] };
export type SimResult = { cars: CarResult[]; laps: number };

/** Pure lap time on a given tyre at a given age (no traffic). */
export function tyreLap(cfg: RaceCfg, t: Tyre, age: number, lap: number, carPace: number, outLap: boolean) {
  const over = Math.max(0, age - t.cliff);
  return cfg.baseLap + carPace + t.pace + t.deg * age + t.cliffDeg * over
    - cfg.fuelPerLap * lap + (outLap ? t.warmup : 0);
}

export function simulate(cfg: RaceCfg, tyres: Record<Compound, Tyre>, cars: CarCfg[], playerStints: Stint[]): SimResult {
  const res: CarResult[] = cars.map((car) => {
    const stints = (car.player ? playerStints : car.strategy!).slice().sort((a, b) => a[1] - b[1]);
    return { car, laps: [], startCum: (car.grid - 1) * cfg.gridGap, stints };
  });

  const stintFor = (r: CarResult, lap: number) => {
    let s = r.stints[0];
    for (const st of r.stints) if (st[1] < lap) s = st; // a stint starting on lap N means you pitted at end of lap N
    return s;
  };

  for (let lap = 1; lap <= cfg.laps; lap++) {
    // Track order at the start of this lap
    const prevCum = (r: CarResult) => (lap === 1 ? r.startCum : r.laps[lap - 2].cum);
    const order = res.slice().sort((a, b) => prevCum(a) - prevCum(b));
    const done: { r: CarResult; cum: number; raw: number; pitting: boolean }[] = [];

    for (const r of order) {
      const st = stintFor(r, lap);
      const t = tyres[st[0]];
      const age = lap - st[1] - 1;
      const outLap = st[1] > 0 && age === 0;
      const pitting = r.stints.some((s) => s[1] === lap);
      let raw = tyreLap(cfg, t, age, lap, r.car.pace, outLap);
      if (pitting) raw += cfg.pitLoss;
      let cum = prevCum(r) + raw;
      let held = 0;
      const passed: string[] = [];

      // Traffic: compare with the cars ahead on track that have already been resolved this lap
      if (!pitting) {
        for (const ahead of done.slice().reverse()) {
          if (ahead.pitting) continue;
          if (cum < ahead.cum + cfg.followGap) {
            const aheadPure = ahead.raw;
            const delta = aheadPure - raw; // how much faster we are this lap
            if (delta > cfg.overtakeDelta && prevCum(r) - prevCum(ahead.r) < 1.6) {
              passed.push(ahead.r.car.short); // clean pass
            } else {
              const stuck = ahead.cum + cfg.followGap + cfg.dirtyAir;
              held += stuck - cum;
              cum = stuck;
            }
          }
        }
      }
      // Cars that pitted get passed on track by anyone faster in cumulative terms; positions sort that out.
      done.push({ r, cum, raw, pitting });
      r.laps.push({ cum, lapTime: cum - prevCum(r), pos: 0, tyre: st[0], age, pitted: pitting, held, passed });
    }
    const sorted = res.slice().sort((a, b) => a.laps[lap - 1].cum - b.laps[lap - 1].cum);
    sorted.forEach((r, i) => (r.laps[lap - 1].pos = i + 1));
  }
  return { cars: res, laps: cfg.laps };
}

export function validateStints(stints: Stint[], laps: number): string | null {
  if (new Set(stints.map((s) => s[0])).size < 2) return 'In a dry race you must use at least two different compounds. Pick another tyre for one of your stints.';
  const pits = stints.slice(1).map((s) => s[1]);
  if (pits.some((p) => p < 1 || p >= laps)) return `Pit laps need to be between 1 and ${laps - 1}.`;
  if (new Set(pits).size !== pits.length) return 'Two stops on the same lap? Ambitious. Pick different laps.';
  for (let i = 1; i < pits.length; i++) if (pits[i] <= pits[i - 1]) return 'Your second stop needs to come after your first.';
  return null;
}

/** Plain-language explanation of what happened to the player. */
export function explain(sim: SimResult, cfg: RaceCfg, tyres: Record<Compound, Tyre>): { headline: string; points: string[]; best?: { label: string; pos: number } } {
  const me = sim.cars.find((c) => c.car.player)!;
  const start = me.car.grid;
  const fin = me.laps[sim.laps - 1].pos;
  const points: string[] = [];
  const diff = start - fin;
  const headline = diff > 0 ? `You gained ${diff} place${diff > 1 ? 's' : ''}: P${start} → P${fin}.` : diff < 0 ? `You lost ${-diff} place${diff < -1 ? 's' : ''}: P${start} → P${fin}.` : `You held position: P${start} → P${fin}.`;

  // Stints & cliffs
  me.stints.forEach((s, i) => {
    const end = i + 1 < me.stints.length ? me.stints[i + 1][1] : sim.laps;
    const len = end - s[1];
    const t = tyres[s[0]];
    if (len > t.cliff) {
      const over = len - t.cliff;
      const cost = (t.cliffDeg * over * (over + 1)) / 2;
      points.push(`Your ${t.label.toLowerCase()}s ran ${len} laps, ${over} past the point where they fall off a cliff. That cost roughly ${cost.toFixed(1)}s in total. This is degradation in action.`);
    } else {
      points.push(`Stint ${i + 1}: ${len} laps on ${t.label.toLowerCase()}s${i === 0 ? '' : ` (pitted end of lap ${s[1]})`}, comfortably inside their useful life.`);
    }
  });

  // Pit stop effects (undercut / losing places)
  me.stints.slice(1).forEach((s) => {
    const lap = s[1];
    const before = me.laps[lap - 2]?.pos ?? start;
    const after = me.laps[Math.min(sim.laps - 1, lap + 3)].pos;
    const rivalsStoppedLater = sim.cars.filter((c) => c !== me && c.stints.slice(1).some((x) => x[1] > lap && x[1] <= lap + 4)).map((c) => c.car.name);
    if (after < before && rivalsStoppedLater.length) points.push(`Your stop on lap ${lap} worked as an undercut: you were P${before} before it and P${after} once ${rivalsStoppedLater.join(' and ')} had stopped too. Fresh tyres made up the time.`);
    else if (after > before) points.push(`After stopping on lap ${lap} you dropped from P${before} to P${after} a few laps later. The ${cfg.pitLoss}s pit-lane cost wasn't fully recovered yet${rivalsStoppedLater.length ? '' : ', and nobody nearby had stopped'}.`);
  });

  // Traffic
  const heldLaps = me.laps.filter((l) => l.held > 0.05);
  if (heldLaps.length >= 2) {
    const lost = heldLaps.reduce((a, l) => a + l.held, 0);
    points.push(`You spent ${heldLaps.length} laps stuck behind slower cars, losing about ${lost.toFixed(1)}s. Being faster isn't enough: you need to be about ${cfg.overtakeDelta}s a lap faster to pass. That's track position.`);
  }
  const passes = me.laps.flatMap((l) => l.passed);
  if (passes.length) points.push(`You made ${passes.length} on-track overtake${passes.length > 1 ? 's' : ''} (${[...new Set(passes)].join(', ')}), thanks to a big enough tyre-pace advantage.`);

  return { headline, points };
}

/** Brute-force a handful of alternatives to show the reader that other answers existed. */
export function bestAlternative(cfg: RaceCfg, tyres: Record<Compound, Tyre>, cars: CarCfg[]) {
  const comps: Compound[] = ['soft', 'medium', 'hard'];
  let best: { stints: Stint[]; pos: number; time: number } | null = null;
  for (const a of comps) for (const b of comps) {
    if (a === b) continue;
    for (let p = 3; p <= cfg.laps - 3; p++) {
      const stints: Stint[] = [[a, 0], [b, p]];
      const sim = simulate(cfg, tyres, cars, stints);
      const me = sim.cars.find((c) => c.car.player)!;
      const last = me.laps[cfg.laps - 1];
      if (!best || last.pos < best.pos || (last.pos === best.pos && last.cum < best.time)) best = { stints, pos: last.pos, time: last.cum };
    }
  }
  return best;
}
