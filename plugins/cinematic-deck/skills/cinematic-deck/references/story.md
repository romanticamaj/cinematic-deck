# Phase 1 — Story

Deliverable: `story/STORY.md`. Model it on the demo's `story/STORY.md`.

Start this conversation by asking about pictures (SKILL.md, "Before you start"): set up Codex for reference images
if the user agrees, so the style anchor and the key art can be decided together with the story.

## Ingredients

1. **Premise (one paragraph).** Who the protagonist is (an ordinary learner with a real deadline), what the
   companion is, why it starts weak, why it must grow. The audience should recognise themselves in the protagonist.
2. **The companion's growth = the curriculum.** List the N ideas, then give the companion one new ability per idea
   (words → memory → hands → plugs → keys → rooms → a goal → a habit → a flock). If an idea can't be shown as an
   ability, it probably isn't one idea yet.
3. **One place per scene.** Real, specific places (with time of day) make the film memorable and give each scene its
   own palette. Order them as a journey.
4. **Scene table.** For each scene: `# · place · time · title · core idea (≤ 34 字) · the hero beat (what we SEE that
   proves the idea) · the slide's 2–4 points`.
5. **Look.** One sentence of material language (e.g. lit paper diorama, bamboo skeleton, gold-foil edges) and the
   lighting per scene.
6. **Bookends.** A title card (key art + film title, `deck.json` `card`) and a finale "map" that recaps all N ideas
   and ends on the contact / call to action. Lint requires both; the finale is the last scene.
7. **The rhythm.** Every story scene ends on its recap slide (story beats → slide → next scene). Show the user the
   shape diagram in SKILL.md so they know what they are getting.

## Beats

Each scene has 2–4 story beats, one of them the hero beat (9–14 s), the others 4–7 s, then the automatic phone-slide
beat. A beat = one camera move + one caption + at most one headline. Write the hero beat first; the others set it
up or land it.

## Review

Send STORY.md to a second model with: "Find muddled metaphors, ideas that need two scenes, and places where the
picture contradicts the lesson." Revise; keep the review next to it (`story/<model>-review.txt`).
