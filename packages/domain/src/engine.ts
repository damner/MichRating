import type {
  Match,
  MatchDelta,
  Player,
  PlayerId,
  PlayerStanding,
  RatingTable,
  Training,
  TrainingResult,
} from "./types";

/** Минимальный личный рейтинг. */
export const RATING_FLOOR = 1;

/** Разница рейтингов пар, начиная с которой встреча ничего не меняет. */
export const SILENT_GAP = 100;

export class RatingInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RatingInputError";
  }
}

/** Рейтинг пары — среднее личных рейтингов. */
export function pairRating(a: number, b: number): number {
  return (a + b) / 2;
}

/**
 * Модуль дельты встречи: (100 − (Pпоб − Pпроигр)) / 10.
 * При разнице ≥ 100 встреча «молчит».
 */
export function matchDelta(winnerPairRating: number, loserPairRating: number): number {
  const gap = winnerPairRating - loserPairRating;
  return gap >= SILENT_GAP ? 0 : (SILENT_GAP - gap) / 10;
}

interface Counter {
  matches: number;
  wins: number;
  losses: number;
}

/**
 * Считает рейтинг по всей истории с нуля.
 *
 * Все встречи тренировки считаются от рейтингов на её начало; дельты суммируются и
 * применяются разом. Тренировки идут последовательно по дате создания.
 */
export function compute(
  players: readonly Player[],
  trainings: readonly Training[],
  matches: readonly Match[],
): RatingTable {
  const playerIndex = new Map<PlayerId, Player>();
  for (const player of players) {
    if (playerIndex.has(player.id)) {
      throw new RatingInputError(`Игрок ${player.id} заведён дважды`);
    }
    if (!Number.isFinite(player.startRating)) {
      throw new RatingInputError(`У игрока ${player.name} некорректный стартовый рейтинг`);
    }
    playerIndex.set(player.id, player);
  }

  const trainingIndex = new Map(trainings.map((training) => [training.id, training]));
  const matchesByTraining = new Map<string, Match[]>();

  for (const match of matches) {
    if (!trainingIndex.has(match.trainingId)) {
      throw new RatingInputError(
        `Встреча ${match.id} ссылается на неизвестную тренировку ${match.trainingId}`,
      );
    }
    const members = [...match.sideA, ...match.sideB];
    if (new Set(members).size !== 4) {
      throw new RatingInputError(`Во встрече ${match.id} игроки повторяются`);
    }
    for (const member of members) {
      if (!playerIndex.has(member)) {
        throw new RatingInputError(`Во встрече ${match.id} неизвестный игрок ${member}`);
      }
    }
    const bucket = matchesByTraining.get(match.trainingId);
    if (bucket) {
      bucket.push(match);
    } else {
      matchesByTraining.set(match.trainingId, [match]);
    }
  }

  const orderedTrainings = [...trainings].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      a.createdAt.localeCompare(b.createdAt) ||
      a.id.localeCompare(b.id),
  );

  const ratings = new Map<PlayerId, number>(players.map((player) => [player.id, player.startRating]));
  const standings = new Map<PlayerId, PlayerStanding>(
    players.map((player) => [
      player.id,
      {
        playerId: player.id,
        rating: player.startRating,
        matches: 0,
        wins: 0,
        losses: 0,
        trainings: 0,
        lastDelta: 0,
        lastTrainingId: null,
        history: [],
      },
    ]),
  );

  const trainingResults: TrainingResult[] = [];
  const matchResults: Record<string, MatchDelta> = {};

  for (const training of orderedTrainings) {
    const startRatings = new Map(ratings);
    const deltas = new Map<PlayerId, number>();
    const counters = new Map<PlayerId, Counter>();
    const trainingMatches = [...(matchesByTraining.get(training.id) ?? [])].sort((a, b) =>
      a.id.localeCompare(b.id),
    );
    let silentMatches = 0;

    const accumulate = (playerId: PlayerId, delta: number, won: boolean) => {
      deltas.set(playerId, (deltas.get(playerId) ?? 0) + delta);
      const counter = counters.get(playerId) ?? { matches: 0, wins: 0, losses: 0 };
      counter.matches += 1;
      if (won) {
        counter.wins += 1;
      } else {
        counter.losses += 1;
      }
      counters.set(playerId, counter);
    };

    for (const match of trainingMatches) {
      const [a1, a2] = match.sideA;
      const [b1, b2] = match.sideB;
      const ratingA = pairRating(ratingAt(startRatings, a1), ratingAt(startRatings, a2));
      const ratingB = pairRating(ratingAt(startRatings, b1), ratingAt(startRatings, b2));

      const winners = match.winner === "A" ? match.sideA : match.sideB;
      const losers = match.winner === "A" ? match.sideB : match.sideA;
      const winnerPairRating = match.winner === "A" ? ratingA : ratingB;
      const loserPairRating = match.winner === "A" ? ratingB : ratingA;

      const delta = matchDelta(winnerPairRating, loserPairRating);
      const byPlayer: Record<PlayerId, number> = {};
      for (const playerId of winners) {
        byPlayer[playerId] = delta;
        accumulate(playerId, delta, true);
      }
      for (const playerId of losers) {
        byPlayer[playerId] = -delta;
        accumulate(playerId, -delta, false);
      }
      if (delta === 0) {
        silentMatches += 1;
      }

      matchResults[match.id] = {
        matchId: match.id,
        pairRatingA: ratingA,
        pairRatingB: ratingB,
        gap: winnerPairRating - loserPairRating,
        delta,
        silent: delta === 0,
        byPlayer,
      };
    }

    const progress = [...counters.keys()].sort().map((playerId) => {
      const before = ratingAt(startRatings, playerId);
      const delta = deltas.get(playerId) ?? 0;
      const after = Math.max(RATING_FLOOR, before + delta);
      const counter = counters.get(playerId) ?? { matches: 0, wins: 0, losses: 0 };
      ratings.set(playerId, after);

      const standing = standings.get(playerId);
      if (standing) {
        standing.rating = after;
        standing.matches += counter.matches;
        standing.wins += counter.wins;
        standing.losses += counter.losses;
        standing.trainings += 1;
        standing.lastDelta = after - before;
        standing.lastTrainingId = training.id;
        standing.history.push({
          trainingId: training.id,
          date: training.date,
          rating: after,
          delta: after - before,
        });
      }

      return {
        playerId,
        before,
        after,
        delta: after - before,
        matches: counter.matches,
        wins: counter.wins,
        losses: counter.losses,
      };
    });

    trainingResults.push({
      trainingId: training.id,
      date: training.date,
      progress,
      matches: trainingMatches.length,
      silentMatches,
    });
  }

  return {
    players: Object.fromEntries(standings),
    trainings: trainingResults,
    matches: matchResults,
  };
}

function ratingAt(ratings: Map<PlayerId, number>, playerId: PlayerId): number {
  const rating = ratings.get(playerId);
  if (rating === undefined) {
    throw new RatingInputError(`Нет рейтинга для игрока ${playerId}`);
  }
  return rating;
}