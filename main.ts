// "Mademoiselle, My Way" — an original inspired-by roller perfume.
// A small data-driven builder: three candidate blends are scored against
// the brief (all public notes present, beginner-simple, balanced pyramid,
// a fresh twist of its own) and the winner is rendered as the recipe.

import { mkdirSync, writeFileSync } from "node:fs";

type Layer = "top" | "heart" | "base";
interface Note { name: string; drops: number; layer: Layer; role: string }
interface Variant {
  title: string;
  twist: string;
  notes: Note[];
  rest: string;
}

const n = (name: string, drops: number, layer: Layer, role: string): Note =>
  ({ name, drops, layer, role });

// The public pyramid every variant must honour.
const REQUIRED: Record<Layer, string[]> = {
  top: ["Sicilian orange", "bergamot"],
  heart: ["May rose", "jasmine", "lychee"],
  base: ["patchouli", "vetiver", "vanilla", "white musk"],
};

const variants: Variant[] = [
  {
    title: "Citrus Veil (top notes last)",
    twist: "keep the citrus veil for last so it stays sparkling",
    rest: "rest 48 hours, shaking daily",
    notes: [
      n("Sicilian orange", 4, "top", "bright opening"),
      n("bergamot", 4, "top", "sparkling lift"),
      n("May rose", 4, "heart", "soft floral core"),
      n("jasmine", 3, "heart", "creamy petals"),
      n("lychee", 3, "heart", "juicy sweetness"),
      n("patchouli", 2, "base", "earthy depth"),
      n("vetiver", 1, "base", "dry green anchor"),
      n("vanilla", 2, "base", "warm rounding"),
      n("white musk", 3, "base", "clean skin finish"),
    ],
  },
  {
    title: "Rose First",
    twist: "lead with rose and let citrus follow",
    rest: "rest a week",
    notes: [
      n("Sicilian orange", 2, "top", "opening"),
      n("bergamot", 2, "top", "lift"),
      n("May rose", 7, "heart", "core"),
      n("jasmine", 4, "heart", "petals"),
      n("lychee", 2, "heart", "fruit"),
      n("patchouli", 3, "base", "depth"),
      n("vetiver", 2, "base", "anchor"),
      n("vanilla", 3, "base", "warmth"),
      n("white musk", 2, "base", "finish"),
    ],
  },
  {
    title: "Dark Base",
    twist: "double the patchouli for a moodier dry-down",
    rest: "rest two weeks",
    notes: [
      n("Sicilian orange", 3, "top", "opening"),
      n("bergamot", 3, "top", "lift"),
      n("May rose", 3, "heart", "core"),
      n("jasmine", 3, "heart", "petals"),
      n("lychee", 4, "heart", "fruit"),
      n("patchouli", 5, "base", "depth"),
      n("vetiver", 3, "base", "anchor"),
      n("vanilla", 2, "base", "warmth"),
      n("white musk", 2, "base", "finish"),
    ],
  },
];

function score(v: Variant): number {
  let s = 0;
  // Every public note present, in its proper layer.
  for (const layer of Object.keys(REQUIRED) as Layer[])
    for (const req of REQUIRED[layer])
      if (v.notes.some((x) => x.name === req && x.layer === layer)) s += 10;
  const total = v.notes.reduce((a, x) => a + x.drops, 0);
  // Beginner strength for a 10 ml roller: roughly 22-28 drops total.
  s -= Math.abs(total - 26);
  // Pyramid balance: top should sparkle, base should not shout.
  const by = (l: Layer) => v.notes.filter((x) => x.layer === l)
    .reduce((a, x) => a + x.drops, 0);
  s -= Math.abs(by("top") - 8) + Math.abs(by("heart") - 10) + Math.abs(by("base") - 8);
  // No long maceration: short rests score higher.
  s += v.rest.includes("48 hours") ? 6 : v.rest.includes("week") ? 0 : -4;
  // Patchouli/vetiver are potent; small doses keep it wearable.
  const patch = v.notes.find((x) => x.name === "patchouli")!.drops;
  s -= Math.max(0, patch - 2) * 3;
  return s;
}

const winner = [...variants].sort((a, b) => score(b) - score(a))[0];
const line = (l: Layer) => winner.notes
  .filter((x) => x.layer === l)
  .map((x) => `${x.name} ${x.drops}`)
  .join(", ");

const text = [
  `Mademoiselle, My Way — Coco Mademoiselle-inspired roller (10 ml)`,
  `Need: 10 ml roller, fractionated coconut oil, oils below (drops). Twist: ${winner.twist}.`,
  `1) Base first: ${line("base")}. Roll between palms 1 minute — this warm musky floor is what lasts.`,
  `2) Heart: ${line("heart")}. Swirl; rose-jasmine-lychee should smell juicy, not jammy.`,
  `3) Top last: ${line("top")}. The late citrus veil keeps the opening bright, not buried.`,
  `4) Fill to neck with coconut oil (26 drops ≈ 13% strength), cap, shake 30 seconds, ${winner.rest}.`,
  `Wrists/neck. Patch-test first; bergamot FCF, keep citrus off sunny skin. Too sharp? +2 musk. Too sweet? +1 vetiver.`,
].join("\n") + "\n";

if (text.length > 800) throw new Error(`entry too long: ${text.length} chars`);
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", text, "utf8");
console.log(`winner=${winner.title} score=${score(winner)} chars=${text.length}`);
