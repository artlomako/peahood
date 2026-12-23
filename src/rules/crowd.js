class Crowd {
  constructor(w, seed, n = 40) {
    this.w = w;
    this.rnd = rngOf(seed ^ 0x5bd1e995);
    this.players = Array.from({ length: n }, () => {
      const x = this.rnd();
      return {
        kind: x < 0.7 ? 'rodzina' : x < 0.85 ? 'gromada' : 'chaos',
        here: 0.5 + this.rnd() * 0.45,
        g: this.pick(),
      };
    });
  }
  pick() {
    const a = this.w.alive;
    return a[Math.floor(this.rnd() * a.length)];
  }
  heir(g) {
    const live = a => a.filter(k => !k.dead),
      k = live(g.kids),
      n = live(g.kids.flatMap(c => c.kids));
    return k.at(-1) || n.at(-1) || this.pick();
  }
  worth(g, v) {
    const x = this.w.water + v,
      s = Math.sign(x);
    if (Math.abs(x) >= EDGE) return 0.3 - this.w.hurt(g, s);
    return 0.3 * plenty(g.desert, x) - (Math.abs(x) === EDGE - 1 ? 0.11 * this.w.hurt(g, s) : 0);
  }
  vote(p) {
    if (p.kind === 'chaos') return Math.floor(this.rnd() * 3) - 1;
    if (p.kind === 'gromada') return -Math.sign(this.w.water);
    return [-1, 0, 1].map(v => [v, this.worth(p.g, v) + this.rnd() * 0.05]).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  }
  decide(mine) {
    const w = this.w,
      m = w.matter,
      M = MATTERS[m.key],
      k = w.options().length,
      n = Array(k).fill(0);
    for (const p of this.players) {
      if (p.g.dead) p.g = this.heir(p.g);
      if (!p.g || this.rnd() > p.here) continue;
      const v =
        p.kind === 'chaos'
          ? Array.from({ length: k }, () => this.rnd())
          : p.kind === 'gromada'
            ? Array.from({ length: k }, (_, i) => (i ? 0 : 0.35) + this.rnd())
            : M.gain(w, m, p.g).map(x => x + this.rnd() * 0.55);
      n[v.indexOf(Math.max(...v))]++;
    }
    const win = a => {
      const t = Math.max(...a);
      return a.lastIndexOf(t);
    };
    const without = win(n);
    if (mine != null) n[mine]++;
    const vote = win(n);
    return {
      matter: true,
      names: w.options().map(o => o[0]),
      n,
      vote,
      mine,
      decided: mine != null && vote !== without,
    };
  }
  poll(mine) {
    const n = [0, 0, 0],
      land = [
        [0, 0, 0],
        [0, 0, 0],
      ];
    for (const p of this.players) {
      if (p.g.dead) p.g = this.heir(p.g);
      if (!p.g || this.rnd() > p.here) continue;
      const v = this.vote(p) + 1;
      n[v]++;
      if (p.kind === 'rodzina') land[p.g.desert][v]++;
    }
    const win = a => {
      const m = Math.max(...a),
        i = a.indexOf(m);
      return a.lastIndexOf(m) === i ? i - 1 : 0;
    };
    const without = win(n);
    if (mine != null) n[mine + 1]++;
    const vote = win(n);
    const top = Math.max(...n);
    return { n, land, vote, mine, tie: n.filter(x => x === top).length > 1, decided: mine != null && vote !== without };
  }
}
