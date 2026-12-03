import { formatDate } from "@michrating/domain";
import { useApp } from "../app-context";
import { Delta, PageTitle, plural } from "../components/ui";
import { href } from "../router";

export function RatingScreen() {
  const { data, table } = useApp();

  const playedTrainings = table.trainings.filter((training) => training.matches > 0);
  const lastTraining = playedTrainings.at(-1);
  const lastProgress = new Map(
    (lastTraining?.progress ?? []).map((progress) => [progress.playerId, progress]),
  );

  const rows = data.players
    .filter((player) => player.active)
    .map((player) => ({ player, standing: table.players[player.id] }))
    .filter((row) => row.standing)
    .sort((a, b) => b.standing.rating - a.standing.rating)
    .map((row) => ({
      ...row,
      lastDelta: lastProgress.get(row.player.id)?.delta,
    }));

  return (
    <div>
      <PageTitle
        eyebrow="MichSport:Среда"
        title="Рейтинг секции"
        description="Личный рейтинг по правилам ЛАБ. Рейтинг пары — среднее личных, дельта — от разницы средних: чем ближе соперники, тем сильнее меняется рейтинг."
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="hidden w-full text-sm sm:table">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-10 px-3 py-3 text-right font-medium">#</th>
              <th className="px-3 py-3 font-medium">Игрок</th>
              <th className="px-3 py-3 text-right font-medium">Рейтинг</th>
              <th className="px-3 py-3 text-right font-medium">Δ</th>
              <th className="px-3 py-3 text-right font-medium">Игр</th>
              <th className="px-3 py-3 text-right font-medium">Тренировок</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row, index) => (
              <tr key={row.player.id} className="group">
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-400">{index + 1}</td>
                <td className="px-3 py-2.5">
                  <a
                    href={href("player", row.player.id)}
                    className="font-medium text-slate-900 group-hover:underline"
                  >
                    {row.player.name}
                  </a>
                </td>
                <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                  {Math.round(row.standing.rating)}
                </td>
                <td className="px-3 py-2.5 text-right">
                  {row.lastDelta === undefined ? (
                    <span className="text-slate-300">—</span>
                  ) : (
                    <Delta value={row.lastDelta} />
                  )}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-500">
                  {row.standing.matches}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-500">
                  {row.standing.trainings}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="divide-y divide-slate-100 sm:hidden">
          {rows.map((row, index) => (
            <li key={row.player.id} className="flex items-center gap-3 px-3 py-2.5">
              <span className="w-5 shrink-0 text-right text-xs tabular-nums text-slate-400">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <a href={href("player", row.player.id)} className="block truncate text-sm font-medium">
                  {row.player.name}
                </a>
                <div className="text-xs text-slate-400">
                  {row.standing.matches} {plural(row.standing.matches, "игра", "игры", "игр")} ·{" "}
                  {row.standing.trainings}{" "}
                  {plural(row.standing.trainings, "тренировка", "тренировки", "тренировок")}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-sm font-semibold tabular-nums">
                  {Math.round(row.standing.rating)}
                </div>
                <div className="text-xs">
                  {row.lastDelta === undefined ? (
                    <span className="text-slate-300">—</span>
                  ) : (
                    <Delta value={row.lastDelta} />
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <span>
          {playedTrainings.length}{" "}
          {plural(playedTrainings.length, "тренировка", "тренировки", "тренировок")},{" "}
          {Object.keys(table.matches).length}{" "}
          {plural(Object.keys(table.matches).length, "игра", "игры", "игр")}
        </span>
        {lastTraining ? <span>последняя — {formatDate(lastTraining.date)}</span> : null}
      </div>
    </div>
  );
}