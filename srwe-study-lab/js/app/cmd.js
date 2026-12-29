/* SRWE Study Lab — typed IOS commands: the answer checker, Tab completion and ? help (no simulator).
 * Compares what the learner typed with a model answer the way IOS reads a line:
 * keywords may be abbreviated ("sh ip int br", "sw mo tr"), interface names may be
 * short or long ("g0/0/1", "gig 0/0/1", "GigabitEthernet0/0/1"), values must match. */
(function (root) {
  'use strict';
  const SRWE = root.SRWE = root.SRWE || {};

  /* Interface types: canonical name and the shortest prefix IOS accepts in practice. */
  const IF_TYPES = [
    ['fastethernet', 1], ['gigabitethernet', 1], ['tengigabitethernet', 2], ['serial', 1], ['loopback', 1],
    ['vlan', 2], ['port-channel', 2], ['ethernet', 1], ['tunnel', 2],
  ];
  /* Keywords that contain digits but are still keywords (abbreviable). */
  const KW_DIGITS = new Set(['dot1q', 'ipv6', 'md5', 'sha1', 'p2p', 'ospfv3', 'ospf', 'rsa', 'aes', 'des', '3des', 'version']);
  /* Words after which the next token(s) are free values, compared exactly (case-insensitive). */
  const VALUE_AFTER = new Set(['hostname', 'name', 'password', 'secret', 'username', 'domain-name', 'community']);
  const TEXT_AFTER = new Set(['description', 'motd', 'login', 'exec']); // rest of the line is free text (banner motd / login / exec)
  /* Single-letter abbreviations that are unambiguous where they are normally used. */
  const ONE_LETTER = new Set(['terminal', 'include', 'exclude', 'begin', 'section']);

  function ifType(word) {
    const w = word.toLowerCase();
    if (!w) return null;
    for (const [name, min] of IF_TYPES) if (w.length >= min && name.startsWith(w)) return name;
    // common two-letter forms that are not plain prefixes
    if (w === 'po') return 'port-channel';
    if (w === 'te') return 'tengigabitethernet';
    return null;
  }
  const IF_NUM = /^\d+(\/\d+)*(\.\d+)?(-\d+)?$/;
  const IF_WORDS = new Set(['interface', 'interfaces', 'range']);

  /* "g0/0/1" or "gig0/0/1.20" in one token */
  function oneTokenIf(tok) {
    const m = /^([a-z][a-z-]*?)(\d+(?:\/\d+)*(?:\.\d+)?(?:-\d+)?)$/i.exec(tok);
    if (!m) return null;
    const t = ifType(m[1]);
    if (!t) return null;
    if (!/\//.test(m[2]) && !['loopback', 'vlan', 'port-channel', 'tunnel'].includes(t)) return null;
    return t + m[2];
  }

  function tokenize(cmd) {
    // one word each, with ranges joined: "fa0/1 - 4", "fa0/1 -4", "fa0/1- 4" -> "fa0/1-4"
    const found = [...String(cmd || '').matchAll(/(?:\d\s*-\s*(?=\d)|\S)+/g)];
    const raw = found.map((m) => m[0].replace(/\s+/g, ''));
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const tok = raw[i];
      const at = found[i].index;
      const prev = out.length ? out[out.length - 1].low : '';
      const prevIsIfWord = IF_WORDS.has(prev) || ['int', 'inter', 'interf', 'interfa', 'interfac'].includes(prev);
      const one = oneTokenIf(tok);
      if (one) { out.push({ raw: tok, low: one, kind: 'if', at }); continue; }
      const t = ifType(tok);
      const next = raw[i + 1];
      if (t && next && IF_NUM.test(next) && (/\//.test(next) || prevIsIfWord)) {
        out.push({ raw: tok + ' ' + next, low: t + next, kind: 'if', at });
        i++;
        continue;
      }
      out.push({ raw: tok, low: tok.toLowerCase(), kind: 'w', at });
    }
    return out;
  }

  /* split off an output filter: "show x | include y" */
  function splitFilter(cmd) {
    const m = /^(.*?)\s\|\s?(.*)$/.exec(String(cmd || ''));
    return m ? [m[1], m[2]] : [String(cmd || ''), null];
  }

  function expandV6(a) {
    a = a.toLowerCase();
    let len = '';
    const k = a.indexOf('/');
    if (k >= 0) { len = a.slice(k); a = a.slice(0, k); }
    if (!/^[0-9a-f:]+$/.test(a) || a.indexOf(':') < 0) return null;
    const halves = a.split('::');
    if (halves.length > 2) return null;
    const head = halves[0] ? halves[0].split(':') : [];
    const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
    const fill = halves.length === 2 ? 8 - head.length - tail.length : 0;
    const parts = head.concat(new Array(Math.max(0, fill)).fill('0'), tail);
    if (parts.length !== 8) return null;
    return parts.map((p) => p.replace(/^0+(?=.)/, '')).join(':') + len;
  }
  function sameValue(exp, got) {
    if (exp === got) return true;
    const e6 = expandV6(exp), g6 = expandV6(got);
    if (e6 && g6) return e6 === g6;
    if (/^\d+$/.test(exp) && /^\d+$/.test(got)) return Number(exp) === Number(got);
    if (/^[\d,-]+$/.test(exp)) return exp.replace(/\s/g, '') === got.replace(/\s/g, '');
    return exp.toLowerCase() === got.toLowerCase();
  }
  function isValueToken(tok, prevExp) {
    if (tok.kind === 'if') return false;
    if (prevExp && VALUE_AFTER.has(prevExp)) return true;
    const w = tok.low;
    if (/[0-9:.]/.test(w) && !KW_DIGITS.has(w)) return true;
    if (/^[*#$%^&]/.test(w)) return true;
    return false;
  }
  function keywordOk(exp, got) {
    if (got === exp) return true;
    if (!exp.startsWith(got)) return false;
    if (got.length >= 2) return true;
    return got.length === 1 && ONE_LETTER.has(exp);
  }
  function freeText(s) {
    s = String(s).trim();
    if (s.length >= 2 && /[^A-Za-z0-9\s]/.test(s[0]) && s[s.length - 1] === s[0]) s = s.slice(1, -1);
    return s.replace(/\s+/g, ' ').trim().toLowerCase();
  }

  /* Compare one command (no filter) — returns 'ok' | 'wrong' | 'value' */
  function compareCmd(expected, typed) {
    const e = tokenize(expected), g = tokenize(typed);
    let reason = 'ok';
    for (let i = 0; i < e.length; i++) {
      const et = e[i], gt = g[i];
      const prev = i ? e[i - 1].low : '';
      const textStart = i < e.length - 1 && (et.low === 'description' || (i === 1 && e[0].low === 'banner' && TEXT_AFTER.has(et.low)));
      if (textStart) {
        // keyword itself, then the rest of the line is free text
        if (!gt || !keywordOk(et.low, gt.low)) return 'wrong';
        const restE = e.slice(i + 1).map((t) => t.raw).join(' ');
        const restG = g.slice(i + 1).map((t) => t.raw).join(' ');
        return freeText(restE) === freeText(restG) ? reason : 'value';
      }
      if (!gt) return 'wrong';
      if (et.kind === 'if' || gt.kind === 'if') {
        if (et.kind !== gt.kind) return 'wrong';
        if (et.low !== gt.low) reason = 'value';
        continue;
      }
      if (isValueToken(et, prev)) {
        if (!sameValue(et.raw, gt.raw)) reason = 'value';
        continue;
      }
      if (!keywordOk(et.low, gt.low)) return 'wrong';
    }
    if (g.length > e.length) return 'wrong';
    return reason;
  }

  function compareFilter(expF, gotF) {
    if (!expF && !gotF) return 'ok';
    if (!expF || !gotF) return 'filter';
    const e = expF.trim().split(/\s+/), g = gotF.trim().split(/\s+/);
    if (!g.length || !keywordOk(e[0].toLowerCase(), g[0].toLowerCase())) return 'filter';
    return e.slice(1).join(' ') === g.slice(1).join(' ') ? 'ok' : 'filter';
  }

  /* spec: { answer, accept?: [alternative full answers] } */
  function check(spec, typed) {
    const answers = [spec.answer].concat(spec.accept || []);
    const [gotCmd, gotF] = splitFilter(typed);
    let best = 'wrong';
    const rank = { ok: 3, value: 2, filter: 1, wrong: 0 };
    for (const a of answers) {
      const [expCmd, expF] = splitFilter(a);
      let r = compareCmd(expCmd, gotCmd);
      if (r === 'ok') r = compareFilter(expF, gotF);
      if (rank[r] > rank[best]) best = r;
      if (best === 'ok') break;
    }
    if (!String(typed || '').trim()) best = 'wrong';
    return { ok: best === 'ok', reason: best };
  }

  /* ---------- Tab and ? ----------
   * One tree of words per CLI mode, built from every command typed in the course. Values are stored
   * as the placeholders IOS shows, so help never gives away an answer. */
  const VALUES = [ // placeholder, a whole value, the start of one
    ['<number>', /^\d+$/, /^\d*$/],
    ['A.B.C.D', /^\d+(\.\d+){3}$/, /^[\d.]*$/],
    ['X:X:X:X::X', /^[0-9a-f:]*:[0-9a-f:]*$/i, /^[0-9a-f:]*$/i],
    ['X:X:X:X::X/<0-128>', /^[0-9a-f:]*:[0-9a-f:]*\/\d+$/i, /^[0-9a-f:]*(\/\d*)?$/i],
    ['/nn', /^\/\d+$/, /^(\/\d*)?$/],
    ['WORD', /./, /^/],
  ];
  const IF_NAMES = ['FastEthernet', 'GigabitEthernet', 'TenGigabitEthernet', 'Serial', 'Loopback', 'Vlan', 'Port-channel', 'Tunnel'];
  const node = (word) => ({ word, kids: new Map(), end: false, endNo: false });
  const kid = (n, key, word) => { if (!n.kids.has(key)) n.kids.set(key, node(word)); return n.kids.get(key); };
  const lineNode = () => { const n = node('LINE'); n.end = n.endNo = true; n.kids.set('LINE', n); return n; }; // free text to the end of the line
  const isText = (toks, i) => toks[i - 1] && (toks[i - 1].low === 'description' || (i === 2 && toks[0].low === 'banner'));
  const IF_NUMBER = node('<number>'); // "interface vlan" typed, its number still to come

  /* "S1(config-if)#" -> "config-if"; ranges and subinterfaces take the same commands as an interface */
  function modeOf(prompt) {
    const m = /\(([^)]+)\)/.exec(prompt);
    if (!m) return prompt.slice(-1);
    return ['config-subif', 'config-if-range'].includes(m[1]) ? 'config-if' : m[1];
  }

  function addCommand(top, cmd) {
    const [text, filter] = splitFilter(cmd);
    let toks = tokenize(text);
    const no = toks[0].low === 'no';
    if (no) toks = toks.slice(1);
    let n = top;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (isText(toks, i)) { n.kids.set('LINE', lineNode()); return; }
      if (t.kind === 'if') n = kid(n, 'IF', null);
      // names in capitals (an ACL called WEB) are values too
      else if (isValueToken(t, i ? toks[i - 1].low : '') || /^[A-Z][A-Z-]+$/.test(t.raw)) { const v = VALUES.find((x) => x[1].test(t.raw))[0]; n = kid(n, v, v); }
      else n = kid(n, t.low, t.raw);
    }
    if (no) n.endNo = true; else n.end = true;
    if (toks[0].low === 'show' || filter) {
      const pipe = kid(n, '|', '|');
      for (const w of ['begin', 'exclude', 'include', 'section']) kid(pipe, w, w).kids.set('LINE', lineNode());
    }
  }

  let modes = null; // built on first use: the course data loads after this file
  function vocabulary() {
    if (modes) return modes;
    modes = {};
    const top = (mode) => {
      if (!modes[mode]) { modes[mode] = node(null); for (const w of mode.startsWith('config') || mode.endsWith('config') ? ['exit', 'end'] : ['exit']) addCommand(modes[mode], w); }
      return modes[mode];
    };
    const typed = (SRWE.drills || []).flatMap((d) => d.steps).concat((SRWE.quiz || []).filter((q) => q.type === 'cli'));
    for (const s of typed) for (const a of [s.answer].concat(s.accept || [])) addCommand(top(modeOf(s.prompt)), a);
    return modes;
  }

  /* the nodes one finished word can lead to; abbreviations count as they do in the checker */
  function step(n, t, last) {
    if (n.kids.has('LINE')) return [n.kids.get('LINE')];
    if (t.kind === 'if') return n.kids.has('IF') ? [n.kids.get('IF')] : [];
    const exact = n.kids.get(t.low);
    if (exact) return [exact];
    const out = [...n.kids].filter(([key]) => keywordOk(key, t.low)).map(([, k]) => k);
    for (const v of VALUES) if (n.kids.has(v[0]) && v[1].test(t.raw)) out.push(n.kids.get(v[0]));
    if (last && n.kids.has('IF') && ifType(t.low)) out.push(IF_NUMBER);
    return out;
  }

  /* Follow the finished words of a line, then find what fits the word being typed.
   * -> { options: [{ word, key }], cr, bad: position of the first unknown word, or null } */
  function look(top, words, part) {
    let toks = tokenize(words);
    const no = !!toks.length && toks[0].low === 'no';
    if (no) toks = toks.slice(1);
    let at = [top];
    for (let i = 0; i < toks.length; i++) {
      at = at.flatMap((n) => step(n, toks[i], i === toks.length - 1));
      if (!at.length) return { options: [], cr: false, bad: toks[i].at };
    }
    const low = part.toLowerCase();
    const found = new Map();
    const add = (word, key) => found.set(word, { word, key });
    if (at[0] === top && !no && 'no'.startsWith(low) && top.kids.has('end')) add('no', 'no');
    for (const n of at) {
      if (n === IF_NUMBER) { if (/^[\d/.]*$/.test(part)) add('<number>', null); continue; }
      for (const [key, k] of n.kids) {
        if (no && n === top && (key === 'exit' || key === 'end')) continue;
        const v = VALUES.find((x) => x[0] === key);
        if (key === 'IF') { for (const w of IF_NAMES) if (w.toLowerCase().startsWith(low.replace(/\d.*$/, ''))) add(w, /\d/.test(low) ? null : w.toLowerCase()); }
        else if (key === 'LINE') add('LINE', null);
        else if (v) { if (v[2].test(part)) add(key, null); }
        else if (key.startsWith(low)) add(k.word, key);
      }
    }
    return { options: [...found.values()].sort((a, b) => a.word.localeCompare(b.word)), cr: !part && at.some((n) => (no ? n.endNo : n.end)), bad: null };
  }

  function lookup(prompt, text) {
    const part = /\S*$/.exec(text)[0];
    const words = text.slice(0, text.length - part.length);
    const mode = modeOf(prompt), all = vocabulary();
    // like IOS, a submode also takes global configuration commands
    const tops = [all[mode], /config/.test(mode) && mode !== 'config' ? all.config : null].filter(Boolean);
    const res = tops.map((t) => look(t, words, part));
    const hit = res.find((r) => r.options.length || r.cr);
    const bads = res.map((r) => r.bad);
    return Object.assign({ part, words }, hit || { options: [], cr: false, bad: bads.length && !bads.includes(null) ? Math.max(...bads) : null });
  }

  /* what ? shows after `text`; bad = position of the first word no course command has there, or null */
  function help(prompt, text) {
    const r = lookup(prompt, text);
    return { words: r.options.map((o) => o.word).concat(r.cr ? ['<cr>'] : []), bad: r.bad };
  }

  /* the line after Tab, or null when no word or more than one word fits */
  function complete(prompt, text) {
    const r = lookup(prompt, text);
    if (!r.part) return null;
    const fits = r.options.filter((o) => o.key);
    const one = fits.find((o) => o.key === r.part.toLowerCase()) || (fits.length === 1 ? fits[0] : null);
    return one ? r.words + one.key + ' ' : null;
  }

  SRWE.Cmd = { check, help, complete, tokenize, expandV6, sameValue };
})(typeof window !== 'undefined' ? window : globalThis);
