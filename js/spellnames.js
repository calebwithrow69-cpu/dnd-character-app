// Spells the rules file renamed to their full book names (0.1.206). Old names still resolve: saved characters are
// migrated by store.normalize, subclass spell tables and name lookups go through spellName.
export const SPELL_RENAMES = {
  "Tiny Hut": "Leomund's Tiny Hut",
  "Black Tentacles": "Evard's Black Tentacles",
  "Secret Chest": "Leomund's Secret Chest",
  "Faithful Hound": "Mordenkainen's Faithful Hound",
  "Private Sanctum": "Mordenkainen's Private Sanctum",
  "Resilient Sphere": "Otiluke's Resilient Sphere",
  "Telepathic Bond": "Rary's Telepathic Bond",
  "Instant Summons": "Drawmij's Instant Summons",
  "Freezing Sphere": "Otiluke's Freezing Sphere",
  "Irresistible Dance": "Otto's Irresistible Dance",
  "Magnificent Mansion": "Mordenkainen's Magnificent Mansion"
};
export const spellName = n => (typeof n === "string" && Object.prototype.hasOwnProperty.call(SPELL_RENAMES, n)) ? SPELL_RENAMES[n] : n;
