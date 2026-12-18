import crypto from "node:crypto";

// In-memory demo registry. Use PostgreSQL in production so identities survive restarts.
const characters = new Map();
const clean = (v, max=500) => String(v ?? "").trim().slice(0,max);

export function createCharacter(input) {
  const id = input.id || crypto.randomUUID();
  const profile = {
    id, name: clean(input.name,100), description: clean(input.description,1500),
    appearance: clean(input.appearance,2000), wardrobe: clean(input.wardrobe,1000),
    voice: {
      provider: clean(input.voice?.provider,80), voiceId: clean(input.voice?.voiceId,160),
      accent: clean(input.voice?.accent,100), pitch: clean(input.voice?.pitch,80),
      pace: clean(input.voice?.pace,80), texture: clean(input.voice?.texture,200),
      referenceAudioUrl: clean(input.voice?.referenceAudioUrl,1000)
    },
    personality: clean(input.personality,1500), relationships: clean(input.relationships,1500),
    canonFacts: Array.isArray(input.canonFacts) ? input.canonFacts.map(x=>clean(x,300)).slice(0,50) : [],
    referenceImageUrls: Array.isArray(input.referenceImageUrls) ? input.referenceImageUrls.map(x=>clean(x,1000)).slice(0,8) : [],
    createdAt: characters.get(id)?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  if (!profile.name) throw new Error("Character name is required");
  characters.set(id, profile); return profile;
}
export function getCharacter(id) { return characters.get(id) || null; }
export function listCharacters() { return [...characters.values()]; }
export function deleteCharacter(id) { return characters.delete(id); }

export function buildContinuityPrompt(character, scene={}) {
  if (!character) return "";
  const c = character;
  return [
    `CHARACTER LOCK — ${c.name}. This is the same established character, not a redesign.`,
    `IDENTITY: ${c.appearance || c.description}`,
    `WARDROBE: ${scene.wardrobe || c.wardrobe || "Keep the previously established wardrobe unless the story explicitly changes it."}`,
    `PERSONALITY: ${c.personality}`,
    `RELATIONSHIPS / CANON: ${c.relationships}`,
    `CANON FACTS: ${c.canonFacts.join("; ")}`,
    `CONTINUITY: Preserve face geometry, age, body proportions, hair, distinguishing marks and visual identity. Respect scene-specific injuries, props, weather and chronology. Do not reset character state between shots.`,
    `VOICE LOCK: Use provider voice ID '${c.voice.voiceId || "UNASSIGNED"}' with ${c.voice.accent || "the established accent"}, ${c.voice.pitch || "the established pitch"}, ${c.voice.pace || "the established pace"}, ${c.voice.texture || "the established vocal texture"}. Do not substitute, imitate loosely, or randomly alter the voice.`,
    scene.emotionalState ? `CURRENT EMOTIONAL STATE: ${clean(scene.emotionalState,300)}` : "",
    scene.action ? `SCENE ACTION: ${clean(scene.action,500)}` : ""
  ].filter(Boolean).join("\n");
}
