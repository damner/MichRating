export type Side = "A" | "B";
export type PlayerId = string;
export type TrainingId = string;
export type MatchId = string;

export interface Player {
  id: PlayerId;
  name: string;
  startRating: number;
  active: boolean;
}

export interface Training {
  id: TrainingId;
  date: string;
  createdAt: string;
  note?: string;
}

export interface Match {
  id: MatchId;
  trainingId: TrainingId;
  sideA: [PlayerId, PlayerId];
  sideB: [PlayerId, PlayerId];
  winner: Side;
  score?: string;
}

export interface MatchDelta {
  matchId: MatchId;
  pairRatingA: number;
  pairRatingB: number;
  /** Рейтинг победившей пары минус рейтинг проигравшей. */
  gap: number;
  /** Модуль дельты; 0 — «молчащая встреча». */
  delta: number;
  silent: boolean;
  /** Дельта каждого участника: +d победителям, −d проигравшим. */
  byPlayer: Record<PlayerId, number>;
}

export interface PlayerTrainingProgress {
  playerId: PlayerId;
  before: number;
  after: number;
  delta: number;
  matches: number;
  wins: number;
  losses: number;
}

export interface TrainingResult {
  trainingId: TrainingId;
  date: string;
  progress: PlayerTrainingProgress[];
  matches: number;
  silentMatches: number;
}

export interface PlayerHistoryPoint {
  trainingId: TrainingId;
  date: string;
  rating: number;
  delta: number;
}

export interface PlayerStanding {
  playerId: PlayerId;
  rating: number;
  matches: number;
  wins: number;
  losses: number;
  /** Сколько тренировок игрок провёл хотя бы одну встречу. */
  trainings: number;
  lastDelta: number;
  lastTrainingId: TrainingId | null;
  history: PlayerHistoryPoint[];
}

export interface RatingTable {
  players: Record<PlayerId, PlayerStanding>;
  trainings: TrainingResult[];
  matches: Record<MatchId, MatchDelta>;
}