import type { Match, Player, Training } from "@michrating/domain";
import seedData from "./seed/demo.json";

export const SCHEMA_VERSION = 1;

export interface AppData {
  schemaVersion: number;
  seedVersion: string;
  players: Player[];
  trainings: Training[];
  matches: Match[];
}

const STORAGE_KEY = "michrating:data";

function fromSeed(): AppData {
  return structuredClone(seedData) as AppData;
}

function isAppData(value: unknown): value is AppData {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Partial<AppData>;
  if (!Array.isArray(data.players) || !Array.isArray(data.trainings) || !Array.isArray(data.matches)) {
    return false;
  }
  const playersOk = data.players.every(
    (player) =>
      typeof player?.id === "string" &&
      typeof player?.name === "string" &&
      typeof player?.startRating === "number",
  );
  const trainingsOk = data.trainings.every(
    (training) =>
      typeof training?.id === "string" &&
      typeof training?.date === "string" &&
      typeof training?.createdAt === "string",
  );
  const matchesOk = data.matches.every(
    (match) =>
      typeof match?.id === "string" &&
      typeof match?.trainingId === "string" &&
      Array.isArray(match?.sideA) &&
      match.sideA.length === 2 &&
      Array.isArray(match?.sideB) &&
      match.sideB.length === 2 &&
      (match?.winner === "A" || match?.winner === "B"),
  );
  return playersOk && trainingsOk && matchesOk;
}

export function loadData(): AppData {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return saveData(fromSeed());
  }
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!isAppData(parsed) || parsed.schemaVersion !== SCHEMA_VERSION) {
      return saveData(fromSeed());
    }
    const seed = fromSeed();
    if (parsed.seedVersion !== seed.seedVersion) {
      return saveData(seed);
    }
    return parsed;
  } catch {
    return saveData(fromSeed());
  }
}

export function saveData(data: AppData): AppData {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}

export function resetData(): AppData {
  return saveData(fromSeed());
}

export function parseImportedData(raw: string): AppData {
  const parsed: unknown = JSON.parse(raw);
  if (!isAppData(parsed)) {
    throw new Error("Файл не похож на выгрузку MichRating");
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    seedVersion: `import:${new Date().toISOString()}`,
    players: parsed.players,
    trainings: parsed.trainings,
    matches: parsed.matches,
  };
}

export function exportData(data: AppData): string {
  return JSON.stringify(data, null, 2);
}