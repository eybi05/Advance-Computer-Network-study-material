/* SRWE Study Lab — the exam path: home, one page per exam area (Understand, Do, Check) and the command sheet.
 * Everything here is driven by js/data/areas.js and js/data/course.js. */
(function (root) {
  'use strict';
  const SRWE = root.SRWE;
  const App = SRWE.App;
  const h = App.h;
  const exam = SRWE.course.exam;
  const areas = exam.areas;
  const CHECK = 5;

  /* "1 day 3 h 5 min" until the exam, 'in progress' during it, null afterwards */
  App.examCountdown = function (now) {
    now = now === undefined ? Date.now() : now;
    if (now >= Date.parse(exam.end)) return null;
    const min = Math.ceil((Date.parse(exam.start) - now) / 60000);
    if (min <= 0) return 'in progress';
    const d = Math.floor(min / 1440), hr = Math.floor(min % 1440 / 60);
    return [d ? d + (d === 1 ? ' day' : ' days') : null, d || hr ? hr + ' h' : null, min % 60 + ' min'].filter(Boolean).join(' ');
  };

  const nextArea = () => areas.find((a) => !App.areaDone(a)) || null;
  const mock = '#exam-' + SRWE.course.exams[0].key;

  /* ---------------- home ---------------- */
  App.route('home', function (page) {
    const next = nextArea();
    const done = areas.filter(App.areaDone).length;
    const left = h('p', { class: 'home-left' });
    const tick = () => { const t = App.examCountdown(); left.textContent = t === null ? 'The exam is over' : t === 'in progress' ? 'Exam in progress' : t + ' left'; };
    tick();
    const timer = setInterval(tick, 10000);
    App.onLeave(() => clearInterval(timer));
    page.appendChild(h('header', { class: 'home-top' },
      h('h1', null, SRWE.course.code + ' exam'), left,
      h('p', { class: 'muted' }, exam.when + '. ' + exam.stages.map((s) => s.title + ' ' + s.weight + '%').join(', ') + '.'),
      next ? h('a', { class: 'btn primary home-go', href: '#a-' + next.id }, App.icon('play', 18), (done ? 'Continue: ' : 'Start: ') + next.short)
        : h('a', { class: 'btn primary home-go', href: mock }, App.icon('clock', 18), 'All areas done. Take the mock final')));
    page.appendChild(h('div', { class: 'section-title' }, h('h2', null, 'Exam areas'), h('span', { class: 'spacer' }), h('span', { class: 'muted kv' }, done + ' of ' + areas.length + ' done')));
    page.appendChild(h('ol', { class: 'area-list' }, ...areas.map((a, i) => {
      const best = App.bestQuiz(App.areaScope(a));
      return h('li', null, h('a', { class: 'area-row' + (a === next ? ' next' : ''), href: '#a-' + a.id },
        App.led(App.areaDone(a) ? 'on big' : best !== null ? 'half big' : 'big'),
        h('span', { class: 'num kv' }, i + 1), h('span', { class: 'ttl' }, a.title),
        h('span', { class: 'small muted' }, App.areaDone(a) ? 'done' : best !== null ? 'best ' + Math.round(best * 100) + '%' : a.lab ? 'theory + lab' : 'theory')));
    })));
    page.appendChild(h('p', { class: 'muted home-foot' }, 'Lab topics come first: they can count in both parts of the exam. An area is done when you pass its ' + CHECK + '-question check. ', h('a', { href: mock }, 'Take the mock final'), ' at the end.'));
    page.appendChild(h('p', { class: 'muted small home-foot' }, 'Not on the exam: ' + exam.excluded + '. ' + exam.unclear));
    if (!App.storageOk()) page.appendChild(h('p', { class: 'note' }, 'Your browser is blocking local storage, so progress will not be saved after you close this page.'));
  });

  /* ---------------- one exam area ---------------- */
  const commands = (groups) => h('div', { class: 'sheet' }, ...groups.map(([title, cmds]) => h('section', { class: 'sheet-block' }, h('h3', null, title), h('ul', null, ...cmds.map((c) => h('li', null, c))))));

  function drillRow(id, box) {
    const d = SRWE.drills.find((x) => x.id === id);
    const led = App.led(App.drillDone(id) ? 'on big' : 'big');
    const open = () => { box.innerHTML = ''; SRWE.Practice.runDrill(box, d, { onDone: () => { led.className = 'led on big'; } }); };
    return h('button', { class: 'list-item do-row', type: 'button', onclick: open }, led,
      h('span', { class: 'grow' }, h('span', { class: 'ttl' }, 'Type it: ' + d.title.replace(/ \(Syntax Checkers? .*\)$/, ''))), h('span', { class: 'pill' }, d.steps.length + ' steps'));
  }

  App.route('a', function (page, id) {
    const i = areas.findIndex((a) => a.id === id);
    if (i < 0) { page.appendChild(h('div', { class: 'empty' }, 'Unknown exam area. ', h('a', { href: '#home' }, 'Back to home'))); return; }
    const a = areas[i];
    App.pageHead(page, { crumbs: [{ label: 'Home', href: 'home' }, { label: 'Area ' + (i + 1) + ' of ' + areas.length }], title: a.title });

    page.appendChild(h('section', { class: 'area-part', id: 'understand' }, h('h2', null, '1. Understand'),
      h('p', { class: 'big-idea' }, a.idea),
      h('ul', { class: 'points' }, ...a.points.map((p) => h('li', { html: p }))),
      h('h3', null, 'Common mistakes'),
      h('dl', { class: 'mistakes' }, ...a.traps.map(([wrong, right]) => h('div', null, h('dt', { html: wrong }), h('dd', { html: right })))),
      h('details', { class: 'more' }, h('summary', null, 'Want more? Full lessons'),
        h('ul', null, ...a.topics.map((t) => h('li', null, h('a', { href: '#t-' + t + '-read' }, t + ' ' + App.topic(t).title)))))));

    const drillBox = h('div', { class: 'drill-box' });
    const lab = SRWE.labs.find((l) => l.id === a.lab);
    page.appendChild(h('section', { class: 'area-part', id: 'do' }, h('h2', null, '2. Do'),
      a.cmds.length ? commands(a.cmds) : null,
      a.drills.length ? h('div', { class: 'list' }, ...a.drills.map((d) => drillRow(d, drillBox))) : null,
      drillBox,
      lab ? [h('h3', null, 'Build it in Packet Tracer'), h('div', { class: 'list' }, App.labListItem(lab))] : null,
      a.say ? [h('h3', null, 'Say it in your own words'), h('p', null, 'Written questions are on the final. Answer aloud, then open the model answer.'),
        ...App.topic(a.say).understand.explain.map((e) => h('details', { class: 'say' }, h('summary', { html: e.q }), h('p', { html: e.a })))] : null));

    const box = h('div');
    const foot = h('div', { class: 'btn-row area-next' });
    const paintFoot = () => {
      const next = nextArea();
      const passed = App.areaDone(a);
      foot.innerHTML = '';
      foot.append(...[passed ? h('span', { class: 'pill ok' }, 'Area done') : null,
        passed ? h('a', { class: 'btn primary', href: next ? '#a-' + next.id : mock }, next ? 'Next: ' + next.short : 'Take the mock final', App.icon('arrowR', 16)) : null,
        h('a', { class: 'btn ghost', href: '#home' }, 'All areas')].filter(Boolean));
    };
    const start = () => {
      box.innerHTML = '';
      /* least-known questions first, so a second try brings new ones */
      const qs = App.shuffle(SRWE.quiz.filter((q) => a.check.includes(q.id))).sort((x, y) => App.qStat(x.id).right - App.qStat(y.id).right).slice(0, CHECK);
      SRWE.Practice.runQuiz(box, qs, { scope: App.areaScope(a), title: 'Check', again: start, onDone: paintFoot });
    };
    box.appendChild(h('button', { class: 'btn primary', type: 'button', onclick: start }, App.icon('play', 16), App.areaDone(a) ? 'Check again' : 'Start the check'));
    paintFoot();
    page.appendChild(h('section', { class: 'area-part', id: 'check' }, h('h2', null, '3. Check'),
      h('p', { class: 'muted' }, CHECK + ' questions. Get ' + Math.ceil(CHECK * 0.8) + ' right and this area is done.'), box, foot));
  });

  /* ---------------- command sheet ---------------- */
  App.route('sheet', function (page) {
    const print = () => { document.body.classList.add('print-sheet'); root.print(); document.body.classList.remove('print-sheet'); };
    App.pageHead(page, { title: 'Command sheet', lead: 'The commands to know for the lab, on one page.', right: h('button', { class: 'btn', type: 'button', onclick: print }, 'Print the sheet') });
    page.appendChild(h('div', { id: 'sheet' }, commands(areas.flatMap((a) => a.cmds))));
  });
})(typeof window !== 'undefined' ? window : globalThis);
