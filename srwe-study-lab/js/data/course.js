/* The course this app prepares for: what the exam covers, and every practice exam. The home
 * page, the practice exams and the tests all read this file; when the instructor changes the plan,
 * change it here. What each exam area holds is in areas.js.
 *   exams:  mods = balanced across these modules (all when left out); areas + types = an exact mix of
 *           question types, balanced across the exam areas */
(function (root) {
  'use strict';
  const SRWE = root.SRWE = root.SRWE || {};
  const areas = SRWE.areas;
  SRWE.course = {
    code: 'INFT 4732',
    title: 'Advanced Computer Network',
    /* modules the announcement does not name: DHCPv4, SLAAC/DHCPv6, FHRP, static routing and its
       troubleshooting. js/app/scope.js leaves them out of the app; [] brings them back. */
    extras: [7, 8, 9, 15, 16],
    exam: {
      start: '2026-12-30T16:00:00+04:00', end: '2026-12-30T18:00:00+04:00', when: 'Wednesday 30 December 2026, 16:00–18:00',
      stages: [
        { title: 'Lab assessment', weight: 20, text: 'Practical tasks on your own laptop.' },
        { title: 'Final exam', weight: 35, text: 'On paper, closed book: single-answer, multiple-answer and open-ended questions.' },
      ],
      unclear: 'The announcement calls the lab stage “open-book” and also says “closed-book documentation”. Prepare to work without notes unless your instructor confirms otherwise.',
      excluded: 'WAN concepts: VPN and IPsec (week 14)',
      areas,
    },
    exams: [
      { key: 'inft4732', areas, types: { mc: 24, multi: 10, open: 6 }, title: 'INFT 4732 mock final: only the announced topics', n: 40, min: 60 },
      { key: 'm1-4', mods: [1, 2, 3, 4], title: 'Modules 1–4: Switching Concepts, VLANs and Inter-VLAN Routing', n: 40, min: 60 },
      { key: 'm5-6', mods: [5, 6], title: 'Modules 5–6: Redundant Networks', n: 30, min: 45 },
      { key: 'm10-13', mods: [10, 11, 12, 13], title: 'Modules 10–13: L2 Security and WLANs', n: 40, min: 60 },
      { key: 'm14-20', mods: [14, 17, 18, 19, 20], title: 'Modules 14 and 17–20: Routing, OSPF, ACLs, NAT and Network Attacks', n: 40, min: 60 },
      { key: 'final', title: 'Full review: every module', n: 80, min: 110 },
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
