/* SRWE Study Lab — Exam prep: what the announced exam covers (js/data/course.js), weakest areas first. */
(function (root) {
  'use strict';
  const SRWE = root.SRWE;
  const App = SRWE.App;
  const h = App.h;
  const exam = SRWE.course.exam;

  /* "1 day 3 h 5 min" until the exam, 'in progress' during it, null afterwards */
  App.examCountdown = function (now) {
    now = now === undefined ? Date.now() : now;
    if (now >= Date.parse(exam.end)) return null;
    const min = Math.ceil((Date.parse(exam.start) - now) / 60000);
    if (min <= 0) return 'in progress';
    const d = Math.floor(min / 1440), hr = Math.floor(min % 1440 / 60);
    return [d ? d + (d === 1 ? ' day' : ' days') : null, d || hr ? hr + ' h' : null, min % 60 + ' min'].filter(Boolean).join(' ');
  };

  /* how ready an area is: the mean of its topics' four study stages */
  const readiness = (area) => area.topics.reduce((n, id) => n + App.topicPct(App.topic(id)), 0) / area.topics.length;

  App.route('prep', function (page) {
    const c = SRWE.course;
    App.pageHead(page, { crumbs: [{ label: 'Dashboard', href: 'home' }, { label: 'Exam prep' }], title: 'Exam prep: ' + c.code, lead: c.title + '. ' + exam.when + '.' });

    const left = h('p', { class: 'prep-left' });
    const tick = () => { const t = App.examCountdown(); left.textContent = t === null ? 'The exam is over' : t; };
    tick();
    const timer = setInterval(tick, 10000);
    App.onLeave(() => clearInterval(timer));
    page.appendChild(h('section', { class: 'prep-top' },
      h('div', null, left, h('p', { class: 'muted' }, 'Bring your laptop fully charged, with Packet Tracer working.'),
        h('div', { class: 'btn-row' }, h('a', { class: 'btn primary', href: '#exam-' + c.exams[0].key }, App.icon('clock', 16), 'Take the mock final'), h('a', { class: 'btn', href: '#quiz-mistakes' }, 'Retry my mistakes'))),
      h('div', null, h('dl', { class: 'prep-stages' }, ...exam.stages.map((s) => h('div', null, h('dt', null, s.weight + '%'), h('dd', null, h('strong', null, s.title), h('br'), s.text)))),
        h('p', { class: 'note', style: { margin: '16px 0 0' } }, exam.unclear))));

    page.appendChild(h('div', { class: 'section-title' }, h('h2', null, 'What to study, weakest first')));
    page.appendChild(h('ol', { class: 'prep-areas' }, ...exam.areas.map((a) => ({ a, p: readiness(a) })).sort((x, y) => x.p - y.p).map(({ a, p }) => {
      const next = a.topics.find((id) => App.topicPct(App.topic(id)) < 1) || a.topics[0];
      return h('li', { class: 'prep-area' },
        h('div', { class: 'grow' }, h('strong', null, a.title), h('div', { class: 'topics' }, ...a.topics.map((id) => h('a', { href: '#t-' + id + '-read', title: App.topic(id).title }, id)))),
        h('div', null, h('div', { class: 'small muted kv' }, Math.round(p * 100) + '% studied'), App.bar(p, p >= 0.8 ? '' : 'accent')),
        h('a', { class: 'btn small', href: '#t-' + next + '-read', 'aria-label': 'Study ' + a.title + ', topic ' + next }, 'Study ' + next));
    })));
    const named = new Set([].concat(...exam.areas.map((a) => a.topics)));
    const rest = App.modules().filter((m) => !m.topics.some((t) => named.has(t.id)));
    page.appendChild(h('p', { class: 'muted' }, 'Not on the exam: ' + exam.excluded + '. Not named in the announcement, so study them last: ' + rest.map((m) => m.title).join(', ') + '.'));

    page.appendChild(h('div', { class: 'section-title' }, h('h2', null, 'Labs to practise for the lab assessment')));
    page.appendChild(h('div', { class: 'list' }, ...exam.labs.map((id) => App.labListItem(SRWE.labs.find((l) => l.id === id)))));

    const print = () => { document.body.classList.add('print-sheet'); root.print(); document.body.classList.remove('print-sheet'); };
    page.appendChild(h('section', { id: 'sheet' },
      h('div', { class: 'section-title' }, h('h2', null, 'Command sheet'), h('span', { class: 'spacer' }), h('button', { class: 'btn small no-print', type: 'button', onclick: print }, 'Print the sheet')),
      h('div', { class: 'sheet' }, ...exam.sheet.map((b) => h('section', { class: 'sheet-block' }, h('h3', null, h('a', { href: '#t-' + b.t + '-read' }, b.title)), h('ul', null, ...b.cmds.map((x) => h('li', null, x))))))));
  });
})(typeof window !== 'undefined' ? window : globalThis);
