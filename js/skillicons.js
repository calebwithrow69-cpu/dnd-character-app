// One small line icon per skill (24px grid, stroke drawn by the caller) plus the sort orders for the skills list. Pure.
const P = {
  acrobatics: '<circle cx="12" cy="5" r="2"/><path d="M12 8v6M7 10l5-2 5 2M9 21l3-7 3 7"/>',
  animal: '<path d="M12 19c-3 0-5-2-5-4 0-2 2-3 5-3s5 1 5 3c0 2-2 4-5 4z"/><circle cx="6" cy="9" r="1.6"/><circle cx="10" cy="5.5" r="1.6"/><circle cx="14" cy="5.5" r="1.6"/><circle cx="18" cy="9" r="1.6"/>',
  arcana: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z"/>',
  athletics: '<path d="M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12"/>',
  deception: '<path d="M4 9c2-3 6-3 8 0 2-3 6-3 8 0 0 5-3 9-8 9s-8-4-8-9z"/><path d="M8 11h.01M16 11h.01"/>',
  history: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M8 8h7M8 12h7"/>',
  insight: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  intimidation: '<path d="M12 3a7 7 0 00-4 12.7V19h8v-3.3A7 7 0 0012 3z"/><path d="M9.5 11h.01M14.5 11h.01M10 19v2M14 19v2"/>',
  investigation: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l6 6"/>',
  medicine: '<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
  nature: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19c3-5 6-8 10-10"/>',
  perception: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  performance: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="16" r="2.2"/>',
  persuasion: '<path d="M4 5h16v10H12l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  religion: '<path d="M12 3v18M7 8h10"/>',
  sleight: '<path d="M7 14V6a1.5 1.5 0 013 0v5M10 11V4.5a1.5 1.5 0 013 0V11M13 11V6a1.5 1.5 0 013 0v7c0 4-2 7-5 7s-6-2-6-5l-1-3a1.5 1.5 0 013 0z"/>',
  stealth: '<path d="M4 20c2-1 3-5 3-8a5 5 0 0110 0c0 3 1 7 3 8M9 20v-4M15 20v-4"/>',
  survival: '<path d="M12 3c3 4 6 6 6 10a6 6 0 01-12 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3 0-6 2-9z"/>'
};
export const skillIcon = id => `<svg class="skic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[id] || P.perception}</svg>`;
export const SKILL_SORTS = [["name", "A-Z"], ["ability", "Ability"], ["trained", "Trained"]];
// Sorted copy of the skills: A-Z, grouped by ability (then A-Z), or trained first (expertise, trained, rest; A-Z inside).
export function sortSkills(list, how) {
  const rank = s => (s.expert ? 0 : s.proficient ? 1 : 2), n = (a, b) => String(a.label).localeCompare(String(b.label));
  const a = [...list];
  if (how === "ability") return a.sort((x, y) => String(x.ability).localeCompare(String(y.ability)) || n(x, y));
  if (how === "trained") return a.sort((x, y) => rank(x) - rank(y) || n(x, y));
  return a.sort(n);
}
