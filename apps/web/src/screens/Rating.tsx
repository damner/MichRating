import { useApp } from "../app-context";
import { Delta, PageTitle, SilentBadge } from "../components/ui";
import { href } from "../router";

export function RatingScreen() {
  const { data, table } = useApp();

  const rows = data.players
    .filter((player) => player.active)
    .map((player) => ({ player, standing: table.players[player.id] }))
    .filter((row) => row.standing)
    .sort((a, b) => b.standing.rating - a.standing.rating);

  const played = table.trainings.filter((training) => training.matches > 0);
  const lastTraining = played.at(-1);

  return (
    <div>
      <PageTitle
        eyebrow="MichSport:Среда"
        title="Рейтинг секции"
        description="Личный рейтинг по правилам ЛАБ. Рейтинг пары — среднее личных, дельта — от разницы средних: чем ближе соперники, тем сильнее меняется рейтинг."
      />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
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
            {rows.map((row, index) => {
              const standing = row.standing;
              return (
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
                    {Math.round(standing.rating)}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {standing.lastTrainingId ? <Delta value={standing.lastDelta} /> : "—"}
                  </td>
                  <td className="hidden px-3 py-2.5 text-right tabular-nums text-slate-500 sm:table-cell">
                    {standing.matches}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
        <span>
          {played.length} тренировок, {Object.keys(table.matches).length} встреч
        </span>
        {lastTraining ? (
          <span>
            последняя — {lastTraining.date}
            {lastTraining.silentMatches > 0 ? (
              <span className="ml-2 inline-flex items-center gap-1">
                <SilentBadge />
                <span>{lastTraining.silentMatches} вхолостую</span>
              </span>
            ) : null}
          </span>
        ) : null}
        <span className="text-slate-400">
          Встреча с разницей средних ≥100 не меняет рейтинг никому.
        </span>
      </div>
    </div>
  );
}