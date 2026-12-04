import { formatDate } from "@michrating/domain";
import type { Match } from "@michrating/domain";
import { useApp } from "../app-context";
import { buttonGhost, Card, Delta, PageTitle, plural } from "../components/ui";
import { href } from "../router";

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const width = 160;
  const height = 40;
  const step = width / (points.length - 1);
  const path = points
    .map((value, index) => {
      const x = index * step;
      const y = height - ((value - min) / span) * (height - 6) - 3;
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-10 w-40 text-slate-400" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/** Дата на N месяцев раньше. */
function monthsBefore(isoDate: string, months: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date.toISOString().slice(0, 10);
}

export function PlayerScreen({ id }: { id: string }) {
  const { data, table } = useApp();
  const player = data.players.find((item) => item.id === id);

  if (!player) {
    return (
      <div>
        <PageTitle title="Игрок не найден" />
        <a href={href()} className={buttonGhost}>
          К рейтингу
        </a>
      </div>
    );
  }

  const standing = table.players[player.id];
  const names = new Map(data.players.map((item) => [item.id, item.name]));
  const trainings = new Map(data.trainings.map((item) => [item.id, item]));

  const place =
    data.players
      .filter((item) => item.active)
      .map((item) => ({ id: item.id, rating: table.players[item.id]?.rating ?? 0 }))
      .sort((a, b) => b.rating - a.rating)
      .findIndex((item) => item.id === player.id) + 1;

  const lastTrainingDate = data.trainings.reduce(
    (latest, training) => (training.date > latest ? training.date : latest),
    "",
  );
  const cutoff = lastTrainingDate ? monthsBefore(lastTrainingDate, 3) : "";

  const ownMatches = data.matches.filter(
    (match) =>
      (match.sideA.includes(player.id) || match.sideB.includes(player.id)) &&
      (trainings.get(match.trainingId)?.date ?? "") >= cutoff,
  );

  const groups = new Map<string, Match[]>();
  for (const match of ownMatches) {
    const bucket = groups.get(match.trainingId);
    if (bucket) bucket.push(match);
    else groups.set(match.trainingId, [match]);
  }
  const matchGroups = [...groups.entries()]
    .map(([trainingId, items]) => ({
      trainingId,
      items,
      date: trainings.get(trainingId)?.date ?? "",
      delta: table.trainings
        .find((training) => training.trainingId === trainingId)
        ?.progress.find((progress) => progress.playerId === player.id)?.delta,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const partners = new Map<string, { games: number; wins: number; losses: number; delta: number }>();
  for (const match of ownMatches) {
    const isSideA = match.sideA.includes(player.id);
    const side = isSideA ? match.sideA : match.sideB;
    const partnerId = side.find((member) => member !== player.id);
    if (!partnerId) continue;
    const won = match.winner === (isSideA ? "A" : "B");
    const stats = partners.get(partnerId) ?? { games: 0, wins: 0, losses: 0, delta: 0 };
    stats.games += 1;
    stats.wins += won ? 1 : 0;
    stats.losses += won ? 0 : 1;
    stats.delta += table.matches[match.id]?.byPlayer[player.id] ?? 0;
    partners.set(partnerId, stats);
  }
  const partnerRows = [...partners.entries()].sort(
    (a, b) => b[1].games - a[1].games || (names.get(a[0]) ?? "").localeCompare(names.get(b[0]) ?? "", "ru"),
  );

  const fullHistory = standing?.history ?? [];
  const windowStart = fullHistory.findIndex((point) => point.date >= cutoff);
  const startIndex = windowStart === -1 ? fullHistory.length : windowStart;
  const history = fullHistory.slice(startIndex);
  const sparkPoints = [
    startIndex > 0 ? (fullHistory[startIndex - 1]?.rating ?? player.startRating) : player.startRating,
    ...history.map((point) => point.rating),
  ];

  return (
    <div>
      <a href={href()} className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-900">
        ← Рейтинг
      </a>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{player.name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {place ? `${place} место` : "вне таблицы"} · побед {standing?.wins ?? 0}, поражений{" "}
            {standing?.losses ?? 0}
          </p>
        </div>
        <div className="text-right">
          <div className="text-4xl font-semibold tabular-nums">
            {Math.round(standing?.rating ?? player.startRating)}
          </div>
          <Sparkline points={sparkPoints} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">Игры</h2>
            <span className="text-xs text-slate-400">за 3 месяца</span>
          </div>
          <Card>
            {matchGroups.length === 0 ? (
              <p className="px-4 py-6 text-sm text-slate-500">За три месяца игр не было.</p>
            ) : null}
            {matchGroups.map((group, index) => (
              <div key={group.trainingId} className={index > 0 ? "border-t border-slate-100" : ""}>
                <div className="flex items-center justify-between gap-3 bg-slate-50/70 px-4 py-2">
                  <a
                    href={href("trainings", group.trainingId)}
                    className="text-xs font-medium text-slate-600 hover:underline"
                  >
                    {formatDate(group.date)}
                  </a>
                  {group.delta === undefined ? null : (
                    <Delta value={group.delta} className="text-xs" />
                  )}
                </div>
                <div className="divide-y divide-slate-50">
                  {group.items.map((match) => {
                    const isSideA = match.sideA.includes(player.id);
                    const side = isSideA ? match.sideA : match.sideB;
                    const otherSide = isSideA ? match.sideB : match.sideA;
                    const partner = side.find((member) => member !== player.id);
                    const won = match.winner === (isSideA ? "A" : "B");
                    return (
                      <div
                        key={match.id}
                        className="flex items-baseline justify-between gap-3 px-4 py-2"
                      >
                        <div className="min-w-0 text-sm">
                          <span className="font-medium">
                            {partner ? names.get(partner) : "—"}
                          </span>
                          <span className="text-slate-400"> против </span>
                          <span className="text-slate-600">
                            {otherSide.map((member) => names.get(member)).join(", ")}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-baseline gap-3">
                          <span
                            className={`text-xs ${won ? "text-emerald-600" : "text-rose-600"}`}
                          >
                            {won ? "победа" : "поражение"}
                          </span>
                          <Delta
                            value={table.matches[match.id]?.byPlayer[player.id] ?? 0}
                            className="text-sm"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </Card>
        </section>

        <aside className="space-y-6">
          <section>
            <h2 className="mb-2 text-sm font-semibold text-slate-900">С напарниками</h2>
            <Card>
              {partnerRows.length === 0 ? (
                <p className="px-4 py-5 text-sm text-slate-500">Пока не с кем.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="text-[11px] uppercase tracking-wide text-slate-400">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium">Напарник</th>
                      <th className="py-2 text-right font-medium">Игр</th>
                      <th className="py-2 text-right font-medium">В–П</th>
                      <th className="px-4 py-2 text-right font-medium">Δ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {partnerRows.map(([partnerId, stats]) => (
                      <tr key={partnerId}>
                        <td className="px-4 py-2">
                          <a href={href("player", partnerId)} className="truncate hover:underline">
                            {names.get(partnerId) ?? "—"}
                          </a>
                        </td>
                        <td className="py-2 text-right tabular-nums text-slate-500">{stats.games}</td>
                        <td className="py-2 text-right tabular-nums text-slate-500">
                          {stats.wins}–{stats.losses}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Delta value={stats.delta} className="text-xs" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-semibold text-slate-900">История рейтинга</h2>
            <Card className="divide-y divide-slate-50">
              {history.length === 0 ? (
                <p className="px-4 py-5 text-sm text-slate-500">Изменений пока нет.</p>
              ) : null}
              {[...history].reverse().map((point) => (
                <div
                  key={point.trainingId}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <a
                    href={href("trainings", point.trainingId)}
                    className="text-slate-600 hover:text-slate-900 hover:underline"
                  >
                    {formatDate(point.date)}
                  </a>
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums text-slate-900">{Math.round(point.rating)}</span>
                    <Delta value={point.delta} className="text-xs" />
                  </div>
                </div>
              ))}
            </Card>
          </section>
        </aside>
      </div>

      <p className="mt-6 text-xs text-slate-400">
        {standing?.matches ?? 0} {plural(standing?.matches ?? 0, "игра", "игры", "игр")} за всё время
      </p>
    </div>
  );
}