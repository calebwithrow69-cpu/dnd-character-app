// Note templates: a skeleton for the recurring note types a campaign keeps.
// Pure data. `cat` matches an existing default category so the note files itself.
// `md` is markdown; the editor converts it with editHtml({ body: md }).
export const NOTE_TEMPLATES = [
  {
    id: "session", label: "Session log", cat: "Session",
    md: "# Session\n\n**Date:** \n**Present:** \n\n## Recap\n\n## What happened\n\n## Decisions\n\n## Loot\n\n## XP\n\n## Next time\n"
  },
  {
    id: "npc", label: "NPC", cat: "NPC",
    md: "# Name\n\n**Role:** \n**Location:** \n**Attitude:** \n\n## Appearance\n\n## Hooks\n\n## Notes\n"
  },
  {
    id: "quest", label: "Quest", cat: "Quest",
    md: "# Quest\n\n**Giver:** \n**Status:** Open\n\n## Objective\n\n## Reward\n\n## Notes\n"
  },
  {
    id: "place", label: "Location", cat: "Place",
    md: "# Location\n\n**Region:** \n\n## Description\n\n## Notable\n\n## Notes\n"
  }
];
export const templateById = id => NOTE_TEMPLATES.find(t => t.id === id) || null;
