/* SRWE Study Lab — leaves the modules in SRWE.course.extras out of the app: lessons, questions, cards,
 * drills, labs and reference. Their data files stay, so emptying that list brings them back. */
(function (root) {
  'use strict';
  const SRWE = root.SRWE;
  const inScope = (num) => !SRWE.course.extras.includes(Number(num));
  const byTopic = (id) => inScope(String(id).split('.')[0]);
  const keep = (list, test) => list.splice(0, list.length, ...list.filter(test));
  keep(SRWE.content.modules, (m) => inScope(m.num));
  for (const list of [SRWE.quiz, SRWE.cards, SRWE.drills, SRWE.reference]) keep(list, (x) => byTopic(x.t));
  keep(SRWE.glossary, (g) => byTopic(g[2]));
  for (const list of [SRWE.labs, SRWE.teacherLabs]) keep(list, (l) => inScope(l.module));
})(typeof window !== 'undefined' ? window : globalThis);
