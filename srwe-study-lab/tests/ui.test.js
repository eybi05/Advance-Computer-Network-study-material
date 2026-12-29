/* End-to-end UI smoke test in headless Google Chrome (no npm packages needed).
 * Run: node tests/ui.test.js          (needs google-chrome on PATH) */
'use strict';
const { spawn } = require('child_process');
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');
const PORT = 9300 + Math.floor(Math.random() * 400);
const PROFILE = path.join(__dirname, '.qa', 'ui-profile-' + process.pid);
const SHOTS = path.join(__dirname, '.qa');

/* ---------- minimal WebSocket client for the DevTools protocol ---------- */
function wsConnect(url) {
  return new Promise((resolve, reject) => {
    const u = new (require('url').URL)(url);
    const key = crypto.randomBytes(16).toString('base64');
    const req = http.request({ host: u.hostname, port: u.port, path: u.pathname, headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Key': key, 'Sec-WebSocket-Version': '13' } });
    req.on('upgrade', (res, socket) => {
      let buf = Buffer.alloc(0), frags = [];
      const handlers = [];
      socket.on('data', (d) => {
        buf = Buffer.concat([buf, d]);
        for (;;) {
          if (buf.length < 2) return;
          const fin = buf[0] & 0x80, op = buf[0] & 0x0f;
          let len = buf[1] & 0x7f, off = 2;
          if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
          else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
          if (buf.length < off + len) return;
          const payload = buf.slice(off, off + len);
          buf = buf.slice(off + len);
          if (op === 9) { send(payload, 0xA); continue; }
          if (op === 8) { socket.end(); return; }
          frags.push(payload);
          if (fin) { const msg = Buffer.concat(frags).toString('utf8'); frags = []; handlers.forEach((hd) => hd(msg)); }
        }
      });
      function send(data, opcode) {
        const payload = Buffer.isBuffer(data) ? data : Buffer.from(data);
        const mask = crypto.randomBytes(4);
        let header;
        if (payload.length < 126) { header = Buffer.alloc(2); header[1] = 0x80 | payload.length; }
        else if (payload.length < 65536) { header = Buffer.alloc(4); header[1] = 0x80 | 126; header.writeUInt16BE(payload.length, 2); }
        else { header = Buffer.alloc(10); header[1] = 0x80 | 127; header.writeBigUInt64BE(BigInt(payload.length), 2); }
        header[0] = 0x80 | (opcode || 1);
        const masked = Buffer.alloc(payload.length);
        for (let i = 0; i < payload.length; i++) masked[i] = payload[i] ^ mask[i % 4];
        socket.write(Buffer.concat([header, mask, masked]));
      }
      resolve({ send: (s) => send(s, 1), onMessage: (f) => handlers.push(f), close: () => socket.end() });
    });
    req.on('error', reject);
    req.end();
  });
}
const getJson = (p) => new Promise((resolve, reject) => {
  http.get({ host: '127.0.0.1', port: PORT, path: p }, (res) => { let s = ''; res.on('data', (d) => { s += d; }); res.on('end', () => { try { resolve(JSON.parse(s)); } catch (e) { reject(e); } }); }).on('error', reject);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- test harness ---------- */
let pass = 0, fail = 0;
const failures = [];
/* UI_ONLY / UI_SKIP (regular expressions on the check name) run part of the suite, e.g. two parts side by side */
const part = (v) => process.env[v] && new RegExp(process.env[v]);
const ONLY = part('UI_ONLY'), SKIP = part('UI_SKIP');
async function check(name, fn) {
  if ((ONLY && !ONLY.test(name)) || (SKIP && SKIP.test(name))) return;
  try { await fn(); pass++; console.log('  ok   ' + name); } catch (e) { fail++; failures.push(name + ': ' + (e && e.message)); console.log('  FAIL ' + name + '\n       ' + (e && e.message)); }
}
const assert = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };

(async function main() {
  fs.mkdirSync(PROFILE, { recursive: true });
  const chrome = spawn('google-chrome', ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT,
    '--user-data-dir=' + PROFILE, '--window-size=1400,1000', 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await getJson('/json'); if (targets.length) break; } catch (e) { /* not ready */ } await sleep(200); }
  const page = targets.find((t) => t.type === 'page');
  const ws = await wsConnect(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = {};
  ws.onMessage((m) => { const o = JSON.parse(m); if (o.id && pending[o.id]) { pending[o.id](o); delete pending[o.id]; } });
  const cmd = (method, params) => new Promise((resolve) => { const i = ++id; pending[i] = resolve; ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  const evaluate = async (expr) => {
    const r = await cmd('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result && r.result.exceptionDetails) throw new Error('page error: ' + JSON.stringify(r.result.exceptionDetails.exception && r.result.exceptionDetails.exception.description));
    return r.result && r.result.result ? r.result.result.value : undefined;
  };
  const go = async (hash) => { await evaluate('location.hash = ' + JSON.stringify(hash) + '; true'); await sleep(350); };
  const errors = async () => evaluate('(window.__srweErrors || []).join("\\n")');
  const shot = async (name) => {
    if (!process.env.UI_SHOTS) return; // set UI_SHOTS=1 to keep screenshots in tests/.qa
    const r = await cmd('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(SHOTS, { recursive: true });
    fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.result.data, 'base64'));
  };
  const typeIn = (line) => evaluate(`(function(){ const i = document.querySelector('.term-in input'); i.focus(); i.value = ${JSON.stringify(line)};
      i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return true; })()`);
  const termText = () => evaluate("document.querySelector('.term-out') ? document.querySelector('.term-out').innerText : ''");
  /* paste text into a lab's device box the way a user would (input event) */
  const paste = (devId, text) => evaluate(`(function(){ document.querySelector('.term-tab[id$="-${devId}"]').click();
      const ta = document.querySelector('textarea[id$="-${devId}"]'); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);

  await cmd('Page.enable');
  await cmd('Runtime.enable');
  await cmd('Page.navigate', { url: URL + '#home' });
  await sleep(1500);

  const nMods = await evaluate('SRWE.App.modules().length');
  await check('home: twelve areas, one main action, five menu entries', async () => {
    assert(await evaluate("document.querySelectorAll('.area-row').length") === 12, 'areas');
    assert(await evaluate("document.querySelectorAll('#page .btn.primary').length") === 1, 'more than one main action');
    assert(await evaluate("document.querySelector('.home-go').getAttribute('href') === '#a-' + SRWE.course.exam.areas[0].id"), 'does not start with the first area');
    assert(await evaluate("document.querySelectorAll('.rail .nav-link').length") === 5, 'menu entries');
    assert(!(await errors()), await errors());
    await shot('ui-home');
  });

  await check('all material: every module and every practice page is still reachable', async () => {
    await go('all');
    assert((await evaluate("document.querySelectorAll('.modcard').length")) === nMods, 'module cards');
    const hrefs = await evaluate("[...document.querySelectorAll('#page .btn-row a')].map(a => a.getAttribute('href').slice(1))");
    assert(hrefs.length === 9, 'practice links');
    for (const r of hrefs) { await go(r); assert(await evaluate("!!document.querySelector('#page h1')") && await evaluate("document.querySelector('.crumbs a').getAttribute('href')") === '#all', r); }
    await shot('ui-all');
  });

  await check('exam areas: every page renders with its points, work and check', async () => {
    for (const a of await evaluate('SRWE.course.exam.areas.map(a => ({ id: a.id, points: a.points.length, drills: a.drills.length, lab: a.lab }))')) {
      await go('a-' + a.id);
      assert(await evaluate("document.querySelectorAll('.area-part').length") === 3 && await evaluate("document.querySelectorAll('.points li').length") === a.points, a.id + ': parts');
      assert(await evaluate("document.querySelectorAll('.do-row').length") === a.drills, a.id + ': drills');
      if (a.lab) assert(await evaluate("!!document.querySelector('a[href=\"#lab-" + a.lab + "\"]')"), a.id + ': lab');
      assert(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), a.id + ' scrolls sideways');
      await shot('ui-area-' + a.id);
    }
    assert(!(await errors()), await errors());
  });

  await check('exam area: a drill runs inside the page and its light turns on', async () => {
    await go('a-acl');
    await evaluate("document.querySelector('.do-row').click(); true");
    const steps = await evaluate("SRWE.drills.find(d => d.id === 'd-acl-std').steps.map(s => s.answer)");
    await typeIn('wrong command');
    assert(/not the command/.test(await termText()), 'wrong command accepted');
    await shot('ui-area-drill');
    for (const s of steps) await typeIn(s);
    assert(await evaluate("document.querySelector('.do-row .led').className") === 'led on big' && await evaluate("!document.querySelector('.done-banner').hidden"), 'drill not done');
  });

  await check('exam area: failing the check keeps it open, passing completes it and offers the next', async () => {
    await go('a-basics');
    const answer = (right) => evaluate(`(async function(){
      const real = SRWE.course.exam.areas[0].check;
      [...document.querySelectorAll('#check button')].find(b => /check|New set/i.test(b.textContent)).click();
      for (let i = 0; i < 5; i++) {
        const text = document.querySelector('#check .qtext').textContent;
        const div = document.createElement('div');
        const q = SRWE.quiz.find(q => { div.innerHTML = q.q; return real.includes(q.id) && div.textContent === text; });
        const input = document.querySelector('#check .qcard input[type=text]');
        if (q.type === 'cli') { input.value = ${right} ? q.answer : 'zzz'; input.dispatchEvent(new Event('input', { bubbles: true })); }
        else {
          const want = q.type === 'multi' ? q.o.slice(0, q.n) : [q.o[0]];
          const plain = (s) => { div.innerHTML = s; return div.textContent.trim(); };
          const opts = [...document.querySelectorAll('#check .opt')];
          const good = opts.filter(o => want.some(w => o.textContent.includes(plain(w))));
          const pick = ${right} ? good : opts.filter(o => !good.includes(o)).slice(0, want.length);
          pick.forEach(o => (o.querySelector('input') || o).click());
        }
        const p = document.querySelector('#check .quiz .btn.primary'); p.click(); p.click();
      }
      return document.querySelector('#check .result-hero').innerText; })()`);
    const bad = await answer(false);
    assert(/0 of 5/.test(bad), 'expected 0 of 5: ' + bad);
    assert(!(await evaluate("SRWE.App.areaDone(SRWE.course.exam.areas[0])")) && await evaluate("!document.querySelector('.area-next .primary')"), 'failed check completed the area');
    const good = await answer(true);
    assert(/5 of 5/.test(good), 'expected 5 of 5: ' + good);
    assert(await evaluate("document.querySelector('.area-next .primary').getAttribute('href')") === '#a-vlans', 'next area not offered');
    await shot('ui-area-passed');
    await go('home');
    assert(await evaluate("document.querySelector('.home-go').getAttribute('href')") === '#a-vlans', 'home does not continue');
    await go('quiz-mistakes');
    assert(await evaluate("!!document.querySelector('.quiz')"), 'missed questions are not under My mistakes');
  });

  /* Packet Tracer output for a solved lab, from the test fixtures */
  const { load } = require('./load');
  const FIX = require('./labs.fixtures');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const NODE = load([...html.matchAll(/<script src="(js\/data\/[^"]+)"/g)].map((m) => m[1]));
  const labDef = (id) => NODE.labs.find((l) => l.id === id);

  await check('lab page shows topology, cabling, start config and tasks', async () => {
    await go('lab-m1-basic-switch');
    assert(await evaluate("!!document.querySelector('.topo svg text')"), 'no topology');
    assert(await evaluate("document.querySelectorAll('.codebox').length >= 1"), 'no starting config block');
    assert(await evaluate("document.querySelectorAll('.task').length") === labDef('m1-basic-switch').tasks.length, 'task count');
    assert((await evaluate("document.querySelector('.need-box').innerText")).includes('show running-config'), 'need box does not ask for show running-config');
    await shot('ui-lab-empty');
  });

  await check('lab: pasting Packet Tracer output turns every task green', async () => {
    const lab = labDef('m1-basic-switch');
    const pasted = FIX[lab.id].solved(lab);
    for (const [d, text] of Object.entries(pasted)) await paste(d, text);
    await sleep(900);
    const done = await evaluate("document.querySelectorAll('.task.done').length + '/' + document.querySelectorAll('.task').length");
    assert(done === lab.tasks.length + '/' + lab.tasks.length, 'tasks done ' + done + '\n' + (await evaluate("[...document.querySelectorAll('.task:not(.done)')].map(t => t.innerText).join('\\n')")));
    assert(await evaluate("!document.querySelector('.done-banner').hidden"), 'done banner hidden');
    assert(await evaluate("document.querySelector('.term-tab[id$=\"-S1\"] .led').className.includes('on')"), 'S1 tab LED not green');
    await shot('ui-lab-done');
  });

  await check('lab: pasted output survives a reload', async () => {
    await sleep(600);
    await cmd('Page.reload');
    await sleep(1500);
    const n = labDef('m1-basic-switch').tasks.length;
    assert(await evaluate("document.querySelectorAll('.task.done').length") === n, 'after reload');
    assert(await evaluate("[...document.querySelectorAll('button')].every(b => !/Mark lab as done|Marked as done/.test(b.textContent) || b.hidden)"), 'done button shown on a lab whose tasks all pass');
  });

  await check('lab: Mark lab as done completes a lab without pasted output, and undoes', async () => {
    await go('lab-m2-mac-table');
    const done = () => evaluate("!!(JSON.parse(localStorage.getItem('srwe-study-lab.v1')).labs['m2-mac-table'] || {}).completed");
    const btns = "[...document.querySelectorAll('button')].filter(b => /Mark lab as done|Marked as done/.test(b.textContent))";
    assert(await evaluate(btns + ".length") === 2, 'expected a done button in the header and under the tasks');
    assert(!(await done()), 'lab already complete');
    await evaluate(btns + "[1].click(); true");
    await sleep(200);
    assert(await done(), 'completion not stored');
    assert(await evaluate("!document.querySelector('.done-banner').hidden && /marked this lab as done/.test(document.querySelector('.done-banner').innerText)"), 'done banner not shown');
    assert(await evaluate(btns + ".every(b => /Marked as done/.test(b.textContent))"), 'buttons not repainted');
    await shot('ui-lab-marked-done');
    await go('labs');
    assert(await evaluate("/complete/.test(document.querySelector('a[href=\"#lab-m2-mac-table\"]').innerText)"), 'lab list does not show complete');
    await go('lab-m2-mac-table');
    await evaluate(btns + "[0].click(); true");
    await sleep(200);
    assert(!(await done()), 'undo not stored');
    assert(await evaluate("document.querySelector('.done-banner').hidden"), 'done banner still shown after undo');
  });

  await check('lab: answer tasks and wrong configuration give feedback', async () => {
    await go('lab-m3-troubleshoot');
    const lab = labDef('m3-troubleshoot');
    const start = FIX[lab.id].start(lab);
    for (const [d, text] of Object.entries(start)) await paste(d, text);
    await sleep(900);
    const bad = await evaluate("[...document.querySelectorAll('.tmsg.bad')].map(e => e.textContent).join(' | ')");
    assert(/VLAN 1, expected VLAN 10/.test(bad), 'no diagnostic for Fa0/6: ' + bad);
    await evaluate("(function(){ const i = document.getElementById('ans-m3-troubleshoot-0'); i.value = '1'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true; })()");
    await sleep(200);
    assert(await evaluate("document.querySelector('.task[data-task=\"0\"]').classList.contains('done')"), 'answer not accepted');
    await shot('ui-lab-troubleshoot');
  });

  await check('drill: all steps accepted, including abbreviations', async () => {
    await go('drill-d-dtp');
    for (const l of ['conf t', 'int fa0/1', 'sw mo dyn des', 'end', 'sh dtp int fa0/1', 'conf t', 'int f0/1', 'switchport mode trunk', 'sw nonegotiate', 'end']) await typeIn(l);
    assert(await evaluate("!document.querySelector('.done-banner').hidden"), 'drill not completed:\n' + (await termText()).slice(-500));
  });

  await check('drill: a wrong command is rejected and the prompt stays', async () => {
    await go('drill-d-vlan');
    await typeIn('configure terminal');
    await typeIn('vlan 30');
    assert((await termText()).includes('Right command, wrong value'), 'no rejection note');
    await typeIn('exit');
    assert((await termText()).includes('not the command this step asks for'), 'exit was not rejected');
    assert(await evaluate("document.querySelector('.term-in .p').textContent") === 'S1(config)#', 'prompt changed');
    await shot('ui-drill');
  });

  /* real key presses, so the browser's own Tab and typing behaviour is part of the test */
  const press = async (key, text, modifiers) => {
    const k = { key, code: key === 'Tab' ? 'Tab' : '', windowsVirtualKeyCode: key === 'Tab' ? 9 : 0, modifiers: modifiers || 0 };
    await cmd('Input.dispatchKeyEvent', Object.assign({ type: text ? 'keyDown' : 'rawKeyDown', text }, k));
    await cmd('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, k));
  };
  const keys = async (s) => { for (const c of s) await press(c, c); };
  const box = (sel) => evaluate(`document.querySelector('${sel}').value`);

  await check('drill: Tab completes, ? lists options, an unknown word gets the ^ marker', async () => {
    await go('drills'); // the check before this one leaves the same drill open
    await go('drill-d-vlan');
    await evaluate("document.getElementById('drill-in').focus(); true");
    await keys('conf'); await press('Tab');
    assert(await box('#drill-in') === 'configure ', 'Tab gave ' + await box('#drill-in'));
    await keys('?');
    assert(await box('#drill-in') === 'configure ', '? changed the line: ' + await box('#drill-in'));
    assert(/configure \?\s+terminal/.test(await termText()), 'no help:\n' + await termText());
    assert(await evaluate("document.activeElement.id") === 'drill-in', 'focus left the prompt');
    await typeIn('configure zzz');
    assert(/\n {13,}\^/.test(await evaluate("[...document.querySelectorAll('.term-out > div')].map(e => e.textContent).join('\\n')")) && (await termText()).includes('% Invalid input detected'), 'no marker');
    await shot('ui-drill-help');
    await evaluate("document.getElementById('drill-in').value = ''; true");
    await press('Tab');
    assert(await evaluate("document.activeElement.id") !== 'drill-in', 'Tab on an empty line must move on');
  });

  await check('quiz: Tab and ? work in a typed question but not in an exam', async () => {
    for (const exam of [false, true]) {
      await go('all');
      await evaluate(`(function(){ const p = document.getElementById('page'); p.innerHTML = '';
        SRWE.Practice.runQuiz(p, [{ id: 'x', t: '1.1', type: 'cli', q: 'Test', prompt: 'S1#', answer: 'configure terminal', ex: '' }], { exam: ${exam} }); return true; })()`);
      await keys('conf'); await keys('?'); await press('Tab');
      const v = await box('#cli-x'), help = await evaluate("document.querySelector('.cli-help') ? document.querySelector('.cli-help').textContent : ''");
      if (exam) assert(v === 'conf?' && !help, 'exam gave help: ' + v + ' / ' + help);
      else assert(v === 'configure ' && help.includes('configure'), 'quiz: ' + v + ' / ' + help);
    }
  });

  await check('quiz: answering every question shows a result and records the attempt', async () => {
    await go('quiz-2.2');
    for (let i = 0; i < 20; i++) {
      const state = await evaluate(`(function(){
        const p = document.querySelector('.quiz .btn.primary');
        if (!p) return 'done';
        if (/See results|Next question/.test(p.textContent)) { p.click(); return 'next'; }
        const opt = document.querySelector('.opt:not([disabled])');
        if (opt) { opt.click(); const q = document.querySelectorAll('.opt'); if (/Choose (\\d)/.test(document.querySelector('.qcard').innerText)) { const n = Number(/Choose (\\d)/.exec(document.querySelector('.qcard').innerText)[1]); for (let k = 1; k < n; k++) q[k].click(); } }
        const sel = document.querySelectorAll('.qcard select'); sel.forEach((s) => { s.selectedIndex = 1; s.dispatchEvent(new Event('change')); });
        const cli = document.querySelector('.cli-q input'); if (cli) { cli.value = 'show version'; cli.dispatchEvent(new Event('input')); }
        if (!p.disabled) p.click();
        return 'checked';
      })()`);
      if (state === 'done') break;
      await sleep(60);
      if (await evaluate("!!document.querySelector('.result-hero')")) break;
    }
    assert(await evaluate("!!document.querySelector('.result-hero')"), 'no result screen');
    await sleep(400); // progress is written to localStorage after a short debounce
    assert(await evaluate("JSON.parse(localStorage.getItem('srwe-study-lab.v1')).quiz.attempts.some(a => a.scope === 'topic:2.2')"), 'attempt not saved');
  });

  await check('every topic quiz can be completed (all question types render and grade)', async () => {
    const topics = await evaluate('SRWE.App.topics().map(t => t.id)');
    let answered = 0;
    for (const t of topics) {
      await go('quiz-' + t);
      for (let i = 0; i < 60; i++) {
        if (await evaluate("!!document.querySelector('.result-hero')")) break;
        const st = await evaluate(`(function(){
          const p = document.querySelector('.quiz .btn.primary');
          if (!p) return 'none';
          if (/See results|Next question/.test(p.textContent)) { p.click(); return 'next'; }
          const card = document.querySelector('.qcard');
          const m = /Choose (\\d)/.exec(card.innerText);
          const opts = [...document.querySelectorAll('.opt:not([disabled])')];
          opts.slice(0, m ? Number(m[1]) : 1).forEach((o) => o.click());
          document.querySelectorAll('.qcard select').forEach((s) => { s.selectedIndex = 1; s.dispatchEvent(new Event('change')); });
          const cli = document.querySelector('.cli-q input'); if (cli) { cli.value = 'show version'; cli.dispatchEvent(new Event('input')); }
          const ta = card.querySelector('textarea'); if (ta) { ta.value = 'my answer'; ta.dispatchEvent(new Event('input')); }
          if (!p.disabled) { p.click(); return 'checked'; }
          return 'stuck';
        })()`);
        if (st === 'checked') answered++;
        if (st === 'stuck' || st === 'none') throw new Error('quiz ' + t + ' stuck at step ' + i + ' (' + st + '): ' + (await evaluate("(document.querySelector('.qcard')||{}).innerText")));
      }
      assert(await evaluate("!!document.querySelector('.result-hero')"), 'quiz ' + t + ' did not finish');
    }
    const total = await evaluate('SRWE.quiz.length');
    assert(answered >= total, 'only ' + answered + ' of ' + total + ' questions answered');
    const e = await errors();
    assert(!e, e);
  });

  await check('practice exams list and start', async () => {
    await go('exam');
    assert(await evaluate("document.querySelectorAll('.list-item').length") === (await evaluate('SRWE.course.exams.length')), 'exam list');
    await go('exam-m1-4-go');
    assert(await evaluate("!!document.querySelector('.qcard') && /Question 1 of 40/.test(document.querySelector('.qhead').innerText)"), 'exam did not start');
  });

  await check('open-ended question: written answer, model answer, and the ticked points decide the result', async () => {
    const run = async (tick) => {
      await go('quiz-19.2');
      await evaluate("(function(){ const p = document.getElementById('page'); p.innerHTML = ''; SRWE.Practice.runQuiz(p, SRWE.quiz.filter(q => q.id === 'o19.2-1'), { scope: 'ui-open' }); return true; })()");
      assert(await evaluate("document.querySelector('.quiz .btn.primary').disabled"), 'Check is enabled without an answer');
      await evaluate("(function(){ const t = document.querySelector('.qcard textarea'); t.value = 'line one'; t.dispatchEvent(new Event('input')); t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true; })()");
      assert(!(await evaluate("!!document.querySelector('.self-grade')")), 'Enter inside the answer submitted it');
      await evaluate("document.querySelector('.quiz .btn.primary').click(); true");
      assert((await evaluate("document.querySelector('.self-grade').innerText")).includes('overload'), 'no model answer');
      await evaluate("[...document.querySelectorAll('.self-grade input')].slice(0, " + tick + ").forEach(c => c.click()); true");
      await evaluate("document.querySelector('.quiz .btn.primary').click(); true");
      return evaluate("document.querySelector('.result-hero').innerText");
    };
    assert(/1 of 1 correct/.test(await run(4)), '4 of 5 points should count as correct');
    assert(/0 of 1 correct/.test(await run(2)), '2 of 5 points should not count');
  });

  await check('mock final: answers are graded at the end, before the result', async () => {
    await go('exam-inft4732-go');
    assert(await evaluate("/Question 1 of 40/.test(document.querySelector('.qhead').innerText)"), 'did not start');
    let wrote = 0;
    for (let i = 0; i < 40; i++) {
      wrote += await evaluate(`(function(){ const t = document.querySelector('.qcard textarea');
        if (!t) { [...document.querySelectorAll('.quiz .btn')].find(b => b.textContent === 'Skip').click(); return 0; }
        t.value = 'essay'; t.dispatchEvent(new Event('input')); document.querySelector('.quiz .btn.primary').click(); return 1; })()`);
    }
    assert(wrote === 6, wrote + ' open questions');
    assert(await evaluate("document.querySelectorAll('.self-grade').length") === 6 && !(await evaluate("!!document.querySelector('.result-hero')")), 'no grading step');
    await evaluate("(function(){ document.querySelectorAll('.self-grade')[0].querySelectorAll('input').forEach(c => c.click()); document.querySelector('.quiz .btn.primary').click(); return true; })()");
    assert(/1 of 40 correct/.test(await evaluate("document.querySelector('.result-hero').innerText")), 'result ' + (await evaluate("document.querySelector('.result-hero').innerText")));
  });

  await check('countdown states, exam facts, phone layout and the printed command sheet', async () => {
    await go('home');
    assert((await evaluate("document.getElementById('page').innerText")).includes('VPN'), 'exclusion not shown');
    const c = await evaluate("(function(){ const s = Date.parse(SRWE.course.exam.start), e = Date.parse(SRWE.course.exam.end), f = SRWE.App.examCountdown; return [f(s - 90060000), f(s - 5400000), f(s + 1000), f(e + 1000)]; })()");
    assert(JSON.stringify(c) === JSON.stringify(['1 day 1 h 1 min', '1 h 30 min', 'in progress', null]), JSON.stringify(c));
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    for (const r of ['home', 'a-ospf', 'sheet', 'all']) {
      await go(r);
      assert(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), r + ': sideways scroll on a phone');
      await shot('ui-phone-' + r);
    }
    await cmd('Emulation.clearDeviceMetricsOverride');
    await go('sheet');
    assert(await evaluate("document.querySelectorAll('.sheet-block').length === SRWE.course.exam.areas.reduce((n, a) => n + a.cmds.length, 0)"), 'command sheet');
    await cmd('Emulation.setEmulatedMedia', { media: 'print' });
    await evaluate("document.body.classList.add('print-sheet'); true");
    const seen = await evaluate("['#sheet', '.rail', '.topbar', '.page-head'].map(q => document.querySelector(q).getClientRects().length > 0)");
    const wide = await evaluate("document.querySelector('#sheet').getBoundingClientRect().width / window.innerWidth");
    await evaluate("document.body.classList.remove('print-sheet'); true");
    await cmd('Emulation.setEmulatedMedia', { media: '' });
    assert(JSON.stringify(seen) === '[true,false,false,false]' && wide > 0.9, 'print: visible ' + seen + ', sheet width ' + wide);
    const e = await errors();
    assert(!e, e);
  });

  await check('extra modules are gone, and old links to them do not break', async () => {
    await go('all');
    assert(await evaluate("[...document.querySelectorAll('.modnum')].every(a => !/ (7|8|9|15|16)$/.test(a.textContent))"), 'extra module listed');
    for (const r of ['prep', 'a-nothing', 'm7', 't-9.2-read', 'lab-m15-static-routes', 'tlab-9.3.3', 'drill-d-dhcp', 'exam-m7-9', 'exam-m7-9-go', 'quiz-7.1', 'quiz-m7', 'cards-m7', 'cards-7.1']) {
      await go(r);
      const e = await errors();
      assert(!e && await evaluate("!!document.querySelector('#page h1, #page .empty') && !/went wrong/.test(document.getElementById('page').innerText)"), r + ': ' + (e || 'broken page'));
    }
  });

  await check('flashcards: reveal and rate with the keyboard', async () => {
    await go('cards-1.1');
    const before = await evaluate("document.querySelector('.fcard .kv').textContent");
    await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true })); true");
    assert(await evaluate("!!document.querySelector('.fcard .back')"), 'answer not revealed');
    await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: '3', bubbles: true })); true");
    const after = await evaluate("document.querySelector('.fcard .kv').textContent");
    assert(before !== after, 'queue did not advance: ' + before + ' -> ' + after);
  });

  await check('understand widgets respond (MAC learning, DTP, 802.1Q, duplex)', async () => {
    await go('t-2.1-understand');
    await evaluate("[...document.querySelectorAll('.widget button')].find(b => /Send frame/.test(b.textContent)).click(); true");
    assert((await evaluate("document.querySelector('.widget table').innerText")).includes('00aa.aaaa.aaaa'), 'MAC not learned');
    await go('t-3.5-understand');
    await evaluate("(function(){ const s = document.getElementById('dtp-a'); s.value = 'dynamic desirable'; s.dispatchEvent(new Event('change')); return true; })()");
    assert((await evaluate("document.querySelector('.widget .feedback').innerText")).includes('Result: Trunk'), 'DTP result wrong');
    await go('t-3.2-understand');
    await evaluate("(function(){ const i = document.getElementById('dq-vid'); i.value = '100'; i.dispatchEvent(new Event('input')); return true; })()");
    assert((await evaluate("document.querySelector('.widget').innerText")).includes('81 00 00 64'), 'tag bytes wrong');
    await go('t-1.2-understand');
    await evaluate("(function(){ const s = document.getElementById('dx-a-d'); s.value = 'full'; s.dispatchEvent(new Event('change')); const t = document.getElementById('dx-a-s'); t.value = '100'; t.dispatchEvent(new Event('change')); return true; })()");
    assert((await evaluate("[...document.querySelectorAll('.widget')].map(w => w.innerText).join(' ')")).includes('Duplex mismatch'), 'duplex mismatch not shown');
  });

  await check('module widgets respond (STP, EtherChannel, HSRP, longest match, floating route)', async () => {
    const pick = (id, v) => evaluate('(function(){ const s = document.getElementById(' + JSON.stringify(id) + '); s.value = ' + JSON.stringify(v) + '; s.dispatchEvent(new Event("change")); return true; })()');
    const text = () => evaluate("[...document.querySelectorAll('.widget')].map(w => w.innerText).join(' | ')");
    /* these two belong to modules left out of the app (course.extras), so render them on their own */
    const widget = (id) => evaluate("(function(){ const p = document.getElementById('page'); p.innerHTML = '<div class=\"widget\"></div>'; SRWE.Widgets." + id + '(p.firstChild); return true; })()');
    await go('t-5.2-understand');
    assert((await text()).includes('S2 wins'), 'default STP root should be S2');
    await pick('stp-S1', '24576');
    assert((await text()).includes('S1 wins'), 'S1 should become root');
    await shot('ui-widget-stp');
    await go('t-6.1-understand');
    await pick('ec-a', 'auto'); await pick('ec-b', 'auto');
    assert((await text()).includes('No channel'), 'auto/auto must not form a channel');
    await widget('hsrpelect');
    await evaluate("[...document.querySelectorAll('.widget button')].find(b => /Fail R1/.test(b.textContent)).click(); true");
    assert(/R2\s*Active/.test(await text()), 'R2 should be active after R1 fails');
    await go('t-14.1-understand');
    await evaluate("(function(){ const i = document.getElementById('lm-dst'); i.value = '8.8.8.8'; i.dispatchEvent(new Event('input')); return true; })()");
    assert((await text()).includes('Forward via 209.165.200.226'), 'default route not chosen');
    await widget('adfloat');
    await pick('af-p', 'OSPF');
    assert((await text()).includes('lower AD'), 'floating AD below OSPF should be flagged');
    const e = await errors();
    assert(!e, e);
  });

  await check('every topic page renders all four stages without errors', async () => {
    const topics = await evaluate('SRWE.App.topics().map(t => t.id)');
    for (const t of topics) for (const st of ['read', 'understand', 'practice', 'apply']) {
      await evaluate('location.hash = ' + JSON.stringify('t-' + t + '-' + st) + '; true');
      await sleep(40);
      if (st === 'understand') {
        const [want, got] = await evaluate('[SRWE.App.topic(' + JSON.stringify(t) + ').understand.widgets.length, document.querySelectorAll(".widget").length]');
        assert(want === got, 'topic ' + t + ': ' + got + ' of ' + want + ' widgets rendered');
      }
    }
    const e = await errors();
    assert(!e, e);
  });

  await check('every Packet Tracer lab page renders', async () => {
    const ids = await evaluate('SRWE.labs.map(l => l.id)');
    for (const id of ids) {
      await evaluate('location.hash = ' + JSON.stringify('lab-' + id) + '; true');
      await sleep(60);
      assert(await evaluate("!!document.querySelector('.topo svg') && document.querySelectorAll('.task').length > 0"), 'lab ' + id + ' did not render');
    }
    const e = await errors();
    assert(!e, e);
  });

  await check('instructor labs: list, activity page, answers, mark as done and links from the study labs', async () => {
    const store = () => evaluate("JSON.parse(localStorage.getItem('srwe-study-lab.v1')).tlabs || {}");
    await go('tlabs');
    const n = await evaluate('SRWE.teacherLabs.length');
    assert(n > 0 && await evaluate("document.querySelectorAll('a.list-item[href^=\"#tlab-\"]').length") === n, 'activity list');
    await go('tlab-3.4.5');
    assert(await evaluate("document.querySelectorAll('.topo svg text').length >= 9"), 'topology');
    assert(await evaluate("decodeURIComponent(document.querySelector('a[download$=\".pka\"]').href).endsWith(\"teacher's lab/3.4.5 Packet Tracer - Configure Trunks.pka\")"), 'download link');
    assert(await evaluate("document.querySelectorAll('.tl-doc pre.cli .p').length > 0"), 'command examples not highlighted');
    assert(await evaluate("document.querySelectorAll('.tl-doc .tl-q textarea').length") === 3, 'answer boxes');
    await evaluate("(function(){ const ta = document.querySelector('.tl-q textarea'); ta.value = 'Native VLAN mismatch does not stop forwarding'; ta.dispatchEvent(new Event('input', { bubbles: true })); return true; })()");
    await sleep(400);
    assert(/Native VLAN/.test(((await store())['3.4.5'] || {}).answers[0] || ''), 'answer not saved');
    assert(await evaluate("/1 of 3 questions answered/.test(document.querySelector('.ptlab-side').innerText)"), 'answer count');
    await shot('ui-teacher-lab');
    await evaluate("[...document.querySelectorAll('button')].find(b => /^Mark as done$/.test(b.textContent)).click(); true");
    await sleep(200);
    assert(((await store())['3.4.5'] || {}).completed > 0, 'done not stored');
    assert(await evaluate("SRWE.App.stages(SRWE.App.topic('3.4')).apply") === 'on', 'Apply LED of topic 3.4 not lit');
    await go('tlab-3.4.5');
    assert(await evaluate("document.querySelector('.tl-q textarea').value.startsWith('Native VLAN') && [...document.querySelectorAll('button')].filter(b => /Marked as done/.test(b.textContent)).length === 2"), 'state after reload');
    await go('t-3.4-apply');
    assert(await evaluate("!!document.querySelector('a[href=\"#tlab-3.4.5\"]')"), 'not listed on the topic Apply tab');
    await go('m3');
    assert(await evaluate("document.querySelectorAll('a[href^=\"#tlab-3.\"]').length >= 5"), 'not listed on the module page');
    await go('lab-m3-trunks');
    assert(await evaluate("!!document.querySelector('a[href=\"#tlab-3.4.5\"]')"), 'study lab does not link its instructor activity');
    await go('tlab-3.4.5');
    await evaluate("[...document.querySelectorAll('button')].find(b => /Marked as done/.test(b.textContent)).click(); true");
    await sleep(200);
    assert(!((await store())['3.4.5'] || {}).completed, 'undo not stored');
  });

  await check('every instructor activity page renders', async () => {
    const ids = await evaluate('SRWE.teacherLabs.map(l => l.id)');
    for (const id of ids) {
      await evaluate('location.hash = ' + JSON.stringify('tlab-' + id) + '; true');
      await sleep(60);
      const [topo, qs, want] = await evaluate("[!!document.querySelector('.topo svg'), document.querySelectorAll('.tl-q textarea').length, SRWE.teacherLabs.find(l => l.id === " + JSON.stringify(id) + ").questions]");
      assert(topo && qs === want && await evaluate("document.querySelector('.tl-doc').innerText.length > 800"), 'activity ' + id + ' did not render');
    }
    const e = await errors();
    assert(!e, e);
  });

  await check('topic stages: mark as read lights the Read LED', async () => {
    await go('t-1.2-read');
    await evaluate("[...document.querySelectorAll('.article-foot .btn')].find(b => /Mark as read/.test(b.textContent)).click(); true");
    await go('m1');
    assert(await evaluate("JSON.parse(localStorage.getItem('srwe-study-lab.v1')).read['1.2'] > 0"), 'read not stored');
  });

  await check('theme toggle and mobile navigation', async () => {
    await go('home');
    await evaluate("[...document.querySelectorAll('.rail-foot button')][0].click(); true");
    assert(await evaluate("document.documentElement.getAttribute('data-theme')") === 'dark', 'theme not dark');
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await go('t-3.4-read');
    await sleep(300);
    assert(await evaluate("getComputedStyle(document.querySelector('.topbar')).display") === 'flex', 'topbar hidden on mobile');
    assert(await evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), 'horizontal page scroll on mobile: ' + await evaluate('document.documentElement.scrollWidth'));
    await shot('ui-mobile-read');
    await evaluate("document.getElementById('menu-btn').click(); true");
    assert(await evaluate("document.getElementById('rail').classList.contains('open')"), 'rail did not open');
    await shot('ui-mobile-nav');
    await evaluate("document.querySelector('.scrim').click(); true");
    await go('lab-m4-roas');
    await sleep(300);
    assert(await evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), 'lab page scrolls sideways on mobile');
    await shot('ui-mobile-lab');
    await go('tlab-3.4.5');
    await sleep(300);
    assert(await evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), 'instructor activity page scrolls sideways on mobile');
    await cmd('Emulation.clearDeviceMetricsOverride');
  });

  await check('no runtime errors were logged', async () => { const e = await errors(); assert(!e, e); });

  ws.close();
  chrome.kill();
  await sleep(300);
  fs.rmSync(PROFILE, { recursive: true, force: true });
  try { if (!fs.readdirSync(SHOTS).length) fs.rmdirSync(SHOTS); } catch (e) { /* keep */ }
  console.log('\nUI tests: ' + pass + ' passed, ' + fail + ' failed');
  if (fail) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exitCode = 1; });
