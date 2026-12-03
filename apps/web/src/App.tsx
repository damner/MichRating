import { useMemo, useState } from "react";
import { compute, formatDelta, formatRating } from "@michrating/domain";
import { loadData } from "./storage";

export default function App() {
  const [data] = useState(() => loadData());

  const table = useMemo(
    () => compute(data.players, data.trainings, data.matches),
    [data],
  );

  const rows = useMemo(
    () =>
      data.players
        .filter((player) => player.active)
        .map((player) => ({
          player,
          standing: table.players[player.id],
        }))
        .filter((row) => row.standing)
        .sort((a, b) => b.standing.rating - a.standing.rating),
    [data, table],
  );

  const lastTraining = table.trainings.at(-1);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <header className="mb-8">
        <p className="text-xs font-medium uppercase tracking-widest text-slate-500">
          MichSport:Среда
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Рейтинг секции
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Личный рейтинг по правилам ЛАБ. Считается по парным встречам: рейтинг пары — среднее
          личных, дельта — от разницы средних.
        </p>
      </header>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-10 px-3 py-3 text-right font-medium">#</th>
              <th className="px-3 py-3 font-medium">Игрок</th>
              <th className="px-3 py-3 text-right font-medium">Рейтинг</th>
              <th className="px-3 py-3 text-right font-medium">Δ</th>
              <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">Встреч</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => (
              <tr key={row.player.id} className="hover:bg-slate-50">
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-400">
                  {index + 1}
                </td>
                <td className="px-3 py-2.5 font-medium">{row.player.name}</td>
                <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                  {formatRating(row.standing.rating)}
                </td>
                <td
                  className={`px-3 py-2.5 text-right tabular-nums ${
                    row.standing.lastDelta > 0
                      ? "text-emerald-600"
                      : row.standing.lastDelta < 0
                        ? "text-rose-600"
                        : "text-slate-400"
                  }`}
                >
                  {row.standing.lastTrainingId ? formatDelta(row.standing.lastDelta) : "—"}
                </td>
                <td className="hidden px-3 py-2.5 text-right tabular-nums text-slate-500 sm:table-cell">
                  {row.standing.matches}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="mt-4 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
        <span>
          {table.trainings.length} тренировок, {Object.keys(table.matches).length} встреч
        </span>
        {lastTraining ? <span>· последняя — {lastTraining.date}</span> : null}
      </footer>
    </div>
  );
}