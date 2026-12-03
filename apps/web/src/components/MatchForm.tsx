import { useState } from "react";
import { compute } from "@michrating/domain";
import type { Match, Player, Side } from "@michrating/domain";
import { useApp } from "../app-context";
import { buttonGhost, buttonPrimary, inputClass, labelClass } from "./ui";

interface MatchFormProps {
  trainingId: string;
  existing?: Match;
  onDone: () => void;
}

export function MatchForm({ trainingId, existing, onDone }: MatchFormProps) {
  const { data, update } = useApp();
  const [sideA1, setSideA1] = useState(existing?.sideA[0] ?? "");
  const [sideA2, setSideA2] = useState(existing?.sideA[1] ?? "");
  const [sideB1, setSideB1] = useState(existing?.sideB[0] ?? "");
  const [sideB2, setSideB2] = useState(existing?.sideB[1] ?? "");
  const [winner, setWinner] = useState<Side>(existing?.winner ?? "A");
  const [score, setScore] = useState(existing?.score ?? "");

  const picked = [sideA1, sideA2, sideB1, sideB2];
  const filled = picked.every(Boolean);
  const unique = new Set(picked).size === 4;
  const valid = filled && unique;

  const players = [...data.players].sort((a, b) => a.name.localeCompare(b.name, "ru"));

  const candidate: Match | null = valid
    ? {
        id: existing?.id ?? "__preview__",
        trainingId,
        sideA: [sideA1, sideA2],
        sideB: [sideB1, sideB2],
        winner,
        score: score.trim() ? score.trim() : undefined,
      }
    : null;

  // Полный пересчёт с включённой встречей даёт ровно ту дельту, которая будет в таблице:
  // встречи тренировки считаются от рейтингов на её начало.
  const preview =
    candidate && unique
      ? compute(data.players, data.trainings, [
          ...data.matches.filter((match) => match.id !== candidate.id),
          candidate,
        ]).matches[candidate.id]
      : null;

  function submit() {
    if (!candidate) return;
    const match: Match = { ...candidate, id: existing?.id ?? crypto.randomUUID() };
    update((prev) => ({
      ...prev,
      matches: existing
        ? prev.matches.map((item) => (item.id === match.id ? match : item))
        : [...prev.matches, match],
    }));
    onDone();
  }

  return (
    <form
      className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <PairFields
          title="Пара A"
          players={players}
          first={sideA1}
          second={sideA2}
          onChangeFirst={setSideA1}
          onChangeSecond={setSideA2}
        />
        <PairFields
          title="Пара B"
          players={players}
          first={sideB1}
          second={sideB2}
          onChangeFirst={setSideB1}
          onChangeSecond={setSideB2}
        />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <span className={labelClass}>Победитель</span>
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-sm font-medium">
            {(["A", "B"] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => setWinner(side)}
                className={`flex-1 rounded-md px-3 py-1.5 transition ${
                  winner === side ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                }`}
              >
                Пара {side}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={labelClass} htmlFor="match-score">
            Счёт (не влияет на рейтинг)
          </label>
          <input
            id="match-score"
            className={inputClass}
            value={score}
            onChange={(event) => setScore(event.target.value)}
            placeholder="21-15, 21-18"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
        {preview ? (
          <>
            <span className="text-slate-500">
              Пара A {Math.round(preview.pairRatingA)} · Пара B {Math.round(preview.pairRatingB)}
            </span>
            <span className="text-slate-400">·</span>
            {preview.silent ? (
              <span className="font-medium text-amber-700">
                разница ≥ 100 — встреча не изменит рейтинг
              </span>
            ) : (
              <span className="font-medium text-slate-700">
                дельта ±{preview.delta.toFixed(1)}
              </span>
            )}
          </>
        ) : (
          <span className="text-slate-400">
            {filled && !unique ? "Игроки повторяются" : "Выберите четырёх разных игроков"}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button type="submit" className={buttonPrimary} disabled={!valid}>
          Сохранить
        </button>
        <button type="button" className={buttonGhost} onClick={onDone}>
          Отмена
        </button>
      </div>
    </form>
  );
}

function PairFields({
  title,
  players,
  first,
  second,
  onChangeFirst,
  onChangeSecond,
}: {
  title: string;
  players: Player[];
  first: string;
  second: string;
  onChangeFirst: (value: string) => void;
  onChangeSecond: (value: string) => void;
}) {
  return (
    <fieldset className="rounded-lg bg-slate-50 p-3">
      <legend className="px-1 text-xs font-medium text-slate-500">{title}</legend>
      <div className="grid gap-2">
        <select className={inputClass} value={first} onChange={(event) => onChangeFirst(event.target.value)}>
          <option value="">— игрок —</option>
          {players.map((player) => (
            <option key={player.id} value={player.id}>
              {player.name}
            </option>
          ))}
        </select>
        <select className={inputClass} value={second} onChange={(event) => onChangeSecond(event.target.value)}>
          <option value="">— игрок —</option>
          {players.map((player) => (
            <option key={player.id} value={player.id}>
              {player.name}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  );
}