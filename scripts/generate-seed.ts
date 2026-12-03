import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const roster: Array<{ name: string; rating: number }> = [
  { name: "Андрей М", rating: 850 },
  { name: "Андрей Ш", rating: 830 },
  { name: "Дима", rating: 810 },
  { name: "Лам", rating: 795 },
  { name: "Юра", rating: 780 },
  { name: "Павел", rating: 765 },
  { name: "Асиф", rating: 750 },
  { name: "Лена", rating: 735 },
  { name: "Дима М", rating: 720 },
  { name: "Аня", rating: 705 },
  { name: "Борода", rating: 690 },
  { name: "Саша Р", rating: 675 },
  { name: "Саша Т", rating: 660 },
  { name: "Макс", rating: 640 },
  { name: "Денис Д", rating: 620 },
  { name: "Денис В", rating: 600 },
];

const DATES = ["2026-11-11", "2026-11-18", "2026-11-25", "2026-12-02"];
const WINDOWS = [0, 2, 4, 1];
const PLAYERS_PER_TRAINING = 12;
const ROUND_ROBIN_PAIRS = 6;
const SEED = 20261203;
const SEED_VERSION = "2026-12-03.1";

function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(SEED);

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = copy[i] as T;
    const b = copy[j] as T;
    copy[i] = b;
    copy[j] = a;
  }
  return copy;
}

const players = roster.map((entry, index) => ({
  id: `p${String(index + 1).padStart(2, "0")}`,
  name: entry.name,
  startRating: entry.rating,
  active: true,
}));

const ratingById = new Map(players.map((player) => [player.id, player.startRating]));

function pairRating(pair: [string, string]): number {
  return ((ratingById.get(pair[0]) ?? 0) + (ratingById.get(pair[1]) ?? 0)) / 2;
}

function makeScore(): string {
  const loserPoints = () => 12 + Math.floor(random() * 8);
  if (random() < 0.3) {
    return `21-${loserPoints()}, ${18 + Math.floor(random() * 3)}-21, 21-${loserPoints()}`;
  }
  return `21-${loserPoints()}, 21-${loserPoints()}`;
}

const trainings: Array<{ id: string; date: string; createdAt: string }> = [];
const matches: Array<{
  id: string;
  trainingId: string;
  sideA: [string, string];
  sideB: [string, string];
  winner: "A" | "B";
  score?: string;
}> = [];

DATES.forEach((date, trainingIndex) => {
  const trainingId = `t${trainingIndex + 1}`;
  trainings.push({
    id: trainingId,
    date,
    createdAt: `${date}T20:${String(trainingIndex * 5).padStart(2, "0")}:00+03:00`,
  });

  const offset = WINDOWS[trainingIndex] ?? 0;
  const attending: typeof players = [];
  for (let i = 0; i < PLAYERS_PER_TRAINING; i += 1) {
    const player = players[(offset + i) % players.length];
    if (player) attending.push(player);
  }

  const sorted = [...attending].sort((a, b) => b.startRating - a.startRating);
  const strongest = sorted.slice(0, 2).map((player) => player.id) as [string, string];
  const weakest = sorted.slice(-2).map((player) => player.id) as [string, string];
  const middle = shuffle(sorted.slice(2, -2));

  const pairs: Array<[string, string]> = [strongest];
  for (let i = 0; i < middle.length; i += 2) {
    const first = middle[i];
    const second = middle[i + 1];
    if (first && second) pairs.push([first.id, second.id]);
  }
  pairs.push(weakest);

  let matchNumber = 0;
  for (let i = 0; i < Math.min(pairs.length, ROUND_ROBIN_PAIRS); i += 1) {
    for (let j = i + 1; j < Math.min(pairs.length, ROUND_ROBIN_PAIRS); j += 1) {
      const sideA = pairs[i] as [string, string];
      const sideB = pairs[j] as [string, string];
      const ratingA = pairRating(sideA);
      const ratingB = pairRating(sideB);
      const probabilityA = 1 / (1 + 10 ** ((ratingB - ratingA) / 400));
      const winner = random() < probabilityA ? "A" : "B";
      matchNumber += 1;
      matches.push({
        id: `${trainingId}-m${matchNumber}`,
        trainingId,
        sideA,
        sideB,
        winner,
        score: makeScore(),
      });
    }
  }
});

const payload = {
  schemaVersion: 1,
  seedVersion: SEED_VERSION,
  players,
  trainings,
  matches,
};

const here = dirname(fileURLToPath(import.meta.url));
const target = resolve(here, "../apps/web/src/seed/demo.json");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(payload, null, 2)}\n`, "utf8");

console.log(`Записано ${matches.length} встреч в ${target}`);