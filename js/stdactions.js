// Standard actions (2024 rules) as walk-throughs. Pure, no DOM, ASCII only.
// kind "check": the action is a d20 test, so the window offers the skills it allows and opens the roll card.
// kind "info": no roll. The window says what the action does, and confirming spends the Action and, where the
// action changes the numbers for the turn, puts a one-round effect on the sheet (Dash: speed doubled).
// Wording is a short summary of the rules, not the book text.

export const STD_FLOW = {
  dash: { kind: "info", steps: ["Your Speed is added to your movement again this turn.", "Difficult terrain still costs extra."],
    effect: (c, d) => ({ name: "Dash", effects: [{ t: "speed", v: d.speed }] }), done: d => `Speed ${d.speed * 2} ft this turn` },
  disengage: { kind: "info", steps: ["Your movement does not provoke Opportunity Attacks for the rest of the turn."],
    effect: () => ({ name: "Disengage", effects: [] }), done: () => "No Opportunity Attacks this turn" },
  dodge: { kind: "info", steps: ["Attack rolls against you have Disadvantage if you can see the attacker.", "You have Advantage on Dexterity saves.", "Ends at the start of your next turn, or if you are Incapacitated or your Speed is 0."],
    effect: () => ({ name: "Dodge", effects: [{ t: "save.dex", op: "adv", name: "Dodge" }] }), done: () => "Dodging until your next turn" },
  help: { kind: "info", steps: ["Pick an ally and a task: an ability check, or an attack against a creature within 5 feet of you.", "Their next d20 Test for it has Advantage."] },
  ready: { kind: "info", steps: ["Choose a trigger you can perceive and the action you take in response.", "When it happens before your next turn, use your Reaction.", "A readied spell uses the slot now and needs Concentration until the trigger."] },
  utilize: { kind: "info", steps: ["Use a non-magical object that needs an action: a lever, a tool, a mechanism.", "Some objects ask for a check. The DM says which."] },
  interact: { kind: "info", steps: ["One free interaction with an object each turn, as part of your move or another action.", "A second one costs the Utilize action."], free: true },
  grapple: { kind: "info", steps: ["Replaces one attack of your Attack action. You need a free hand and the target can be no more than one size larger.", "It makes a Strength or Dexterity save against your save DC.", "On a failure it is Grappled."], dc: "str" },
  shove: { kind: "info", steps: ["Replaces one attack of your Attack action. The target must be no more than one size larger.", "It makes a Strength or Dexterity save against your save DC.", "On a failure you push it 5 feet or knock it Prone."], dc: "str" },
  hide: { kind: "check", steps: ["You must be out of sight, heavily obscured or behind cover.", "Dexterity (Stealth) check against DC 15.", "On a success you have the Invisible condition until found or you stop being hidden."], skills: ["stealth"], dc: 15 },
  influence: { kind: "check", steps: ["Pick how you sway the creature. The DM sets the DC.", "A willing creature may need no roll."], skills: ["deception", "intimidation", "performance", "persuasion", "animal"] },
  search: { kind: "check", steps: ["Wisdom check to find something. The DM sets the DC.", "Pick the skill that fits what you look for."], skills: ["insight", "medicine", "perception", "survival"] },
  study: { kind: "check", steps: ["Intelligence check to recall or work something out. The DM sets the DC.", "Pick the skill that fits the question."], skills: ["arcana", "history", "investigation", "nature", "religion"] }
};

export const flowOf = id => STD_FLOW[String(id || "").replace(/^std:/, "")] || null;

// The skills a check action offers, with the character's bonus, best first.
export function skillChoices(flow, skills) {
  const ids = (flow && flow.skills) || [];
  return ids.map(id => (skills || []).find(s => s.id === id)).filter(Boolean).sort((a, b) => b.bonus - a.bonus);
}
// Save DC for Grapple and Shove: 8 + Strength modifier + Proficiency Bonus.
export const grappleDc = d => 8 + ((d.mods && d.mods.str) || 0) + (d.prof || 0);
