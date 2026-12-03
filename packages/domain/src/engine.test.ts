import { describe, expect, it } from "vitest";
import { compute, matchDelta, pairRating, RatingInputError } from "./engine";
import type { Match, Player, Side, Training } from "./types";

const player = (id: string, startRating: number, active = true): Player => ({
  id,
  name: id,
  startRating,
  active,
});

const training = (id: string, date = "2026-11-11"): Training => ({
  id,
  date,
  createdAt: `${date}T21:00:00+03:00`,
});

const match = (
  id: string,
  trainingId: string,
  sideA: [string, string],
  sideB: [string, string],
  winner: Side,
): Match => ({ id, trainingId, sideA, sideB, winner });

const quad = (ids: [string, string, string, string], rating: number): Player[] =>
  ids.map((id) => player(id, rating));

describe("пара и дельта", () => {
  it("рейтинг пары — среднее", () => {
    expect(pairRating(700, 800)).toBe(750);
  });

  it("равные пары дают максимальную дельту 10", () => {
    expect(matchDelta(700, 700)).toBe(10);
  });

  it("разница 50 даёт 5", () => {
    expect(matchDelta(750, 700)).toBe(5);
  });

  it("разница 100 и больше даёт 0", () => {
    expect(matchDelta(800, 700)).toBe(0);
    expect(matchDelta(850, 700)).toBe(0);
  });

  it("победа андердога не ограничена сверху", () => {
    expect(matchDelta(650, 700)).toBe(15);
  });
});

describe("расчёт тренировки", () => {
  it("равные пары: +10 каждому победителю, −10 каждому проигравшему", () => {
    const players = quad(["a1", "a2", "b1", "b2"], 700);
    const table = compute(players, [training("t1")], [
      match("m1", "t1", ["a1", "a2"], ["b1", "b2"], "A"),
    ]);

    expect(table.players.a1?.rating).toBe(710);
    expect(table.players.a2?.rating).toBe(710);
    expect(table.players.b1?.rating).toBe(690);
    expect(table.players.b2?.rating).toBe(690);

    const result = table.matches.m1;
    expect(result?.delta).toBe(10);
    expect(result?.silent).toBe(false);
    expect(result?.byPlayer).toEqual({ a1: 10, a2: 10, b1: -10, b2: -10 });
  });

  it("разница средних 50: дельта 5", () => {
    const players = [
      player("a1", 750),
      player("a2", 750),
      player("b1", 700),
      player("b2", 700),
    ];
    const table = compute(players, [training("t1")], [
      match("m1", "t1", ["a1", "a2"], ["b1", "b2"], "A"),
    ]);
    expect(table.matches.m1?.delta).toBe(5);
  });

  it("разница средних 100: молчащая встреча, никому ничего", () => {
    const players = [
      player("a1", 800),
      player("a2", 800),
      player("b1", 700),
      player("b2", 700),
    ];
    const table = compute(players, [training("t1")], [
      match("m1", "t1", ["a1", "a2"], ["b1", "b2"], "A"),
    ]);
    expect(table.matches.m1?.delta).toBe(0);
    expect(table.matches.m1?.silent).toBe(true);
    expect(table.trainings[0]?.silentMatches).toBe(1);
    expect(table.players.a1?.rating).toBe(800);
    expect(table.players.b1?.rating).toBe(700);
    expect(table.players.a1?.lastDelta).toBe(0);
  });

  it("победа андердога: +15 при разнице −50", () => {
    const players = [
      player("a1", 650),
      player("a2", 650),
      player("b1", 700),
      player("b2", 700),
    ];
    const table = compute(players, [training("t1")], [
      match("m1", "t1", ["a1", "a2"], ["b1", "b2"], "A"),
    ]);
    expect(table.matches.m1?.delta).toBe(15);
    expect(table.players.a1?.rating).toBe(665);
    expect(table.players.b1?.rating).toBe(685);
  });

  it("рейтинг не опускается ниже 1", () => {
    const players = [player("a1", 5), player("a2", 5), player("b1", 5), player("b2", 5)];
    const table = compute(players, [training("t1")], [
      match("m1", "t1", ["a1", "a2"], ["b1", "b2"], "A"),
    ]);
    expect(table.players.b1?.rating).toBe(1);
  });

  it("сумма дельт тренировки равна нулю", () => {
    const players = [
      player("a1", 700),
      player("a2", 780),
      player("b1", 650),
      player("b2", 820),
      player("c1", 740),
      player("c2", 690),
    ];
    const table = compute(players, [training("t1")], [
      match("m1", "t1", ["a1", "a2"], ["b1", "b2"], "B"),
      match("m2", "t1", ["b1", "b2"], ["c1", "c2"], "A"),
      match("m3", "t1", ["c1", "c2"], ["a1", "a2"], "A"),
    ]);
    const sum = Object.values(table.matches).flatMap((result) =>
      Object.values(result.byPlayer),
    );
    expect(sum.reduce((total, delta) => total + delta, 0)).toBeCloseTo(0, 10);
  });

  it("встречи внутри тренировки не зависят друг от друга", () => {
    const players = [player("x1", 700), player("x2", 700), player("z1", 700), player("z2", 700)];
    const table = compute(players, [training("t1")], [
      match("m1", "t1", ["x1", "x2"], ["z1", "z2"], "A"),
      match("m2", "t1", ["x1", "x2"], ["z1", "z2"], "B"),
    ]);
    // Если бы встречи считались последовательно, вторая встреча дала бы 11, а не 10.
    expect(table.matches.m1?.delta).toBe(10);
    expect(table.matches.m2?.delta).toBe(10);
    expect(table.players.x1?.rating).toBe(700);
    expect(table.trainings[0]?.progress.find((item) => item.playerId === "x1")?.delta).toBe(0);
  });

  it("порядок встреч в массиве не влияет на результат", () => {
    const players = [
      player("a1", 700),
      player("a2", 760),
      player("b1", 720),
      player("b2", 690),
      player("c1", 810),
      player("c2", 640),
    ];
    const matches = [
      match("m1", "t1", ["a1", "a2"], ["b1", "b2"], "A"),
      match("m2", "t1", ["b1", "b2"], ["c1", "c2"], "B"),
      match("m3", "t1", ["c1", "c2"], ["a1", "a2"], "A"),
    ];
    const straight = compute(players, [training("t1")], matches);
    const reversed = compute(players, [training("t1")], [...matches].reverse());

    expect(reversed.players).toEqual(straight.players);
    expect(reversed.matches).toEqual(straight.matches);
  });

  it("рейтинг накапливается от тренировки к тренировке", () => {
    const players = quad(["a1", "a2", "b1", "b2"], 700);
    const trainings = [training("t1", "2026-11-11"), training("t2", "2026-11-18")];
    const matches = [
      match("m1", "t1", ["a1", "a2"], ["b1", "b2"], "A"),
      match("m2", "t2", ["a1", "a2"], ["b1", "b2"], "A"),
    ];
    const table = compute(players, trainings, matches);

    // После первой тренировки пары идут 710 против 690: разница 20, дельта 8.
    expect(table.players.a1?.rating).toBe(718);
    expect(table.players.a1?.history).toHaveLength(2);
    expect(table.players.a1?.history[0]?.rating).toBe(710);
    expect(table.players.a1?.history[1]?.rating).toBe(718);
    expect(table.players.a1?.lastDelta).toBe(8);
    expect(table.players.a1?.trainings).toBe(2);
    expect(table.players.a1?.matches).toBe(2);
    expect(table.players.a1?.lastTrainingId).toBe("t2");
  });

  it("тренировки без встреч не меняют рейтинг", () => {
    const players = quad(["a1", "a2", "b1", "b2"], 700);
    const table = compute(players, [training("t1")], []);
    expect(table.players.a1?.rating).toBe(700);
    expect(table.trainings[0]?.progress).toEqual([]);
  });
});

describe("валидация входа", () => {
  it("неизвестный игрок во встрече", () => {
    expect(() =>
      compute([player("a1", 700)], [training("t1")], [
        match("m1", "t1", ["a1", "ghost"], ["b1", "b2"], "A"),
      ]),
    ).toThrow(RatingInputError);
  });

  it("игрок повторяется во встрече", () => {
    const players = quad(["a1", "a2", "b1", "b2"], 700);
    expect(() =>
      compute(players, [training("t1")], [
        match("m1", "t1", ["a1", "a1"], ["b1", "b2"], "A"),
      ]),
    ).toThrow(/повторяются/);
  });

  it("неизвестная тренировка", () => {
    const players = quad(["a1", "a2", "b1", "b2"], 700);
    expect(() =>
      compute(players, [], [match("m1", "nope", ["a1", "a2"], ["b1", "b2"], "A")]),
    ).toThrow(/неизвестную тренировку/);
  });

  it("дублирующийся игрок в списке", () => {
    expect(() => compute([player("a", 700), player("a", 800)], [], [])).toThrow(/дважды/);
  });
});