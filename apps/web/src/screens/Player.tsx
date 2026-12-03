import { formatDate, formatShortDate } from "@michrating/domain";
import { useApp } from "../app-context";
import { buttonGhost, Card, Delta, PageTitle, SilentBadge } from "../components/ui";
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

  const ownMatches = data.matches.filter(
    (match) => match.sideA.includes(player.id) || match.sideB.includes(player.id),
  );

  const history = [...(standing?.history ?? [])];
  const points = [player.startRating, ...history.map((point) => point.rating)];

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
            {standing?.losses ?? 0} · старт {Math.round(player.startRating)}
          </p>
        </div>
        <div className="text-right">
          <div className="text-4xl font-semibold tabular-nums">
            {Math.round(standing?.rating ?? player.startRating)}
          </div>
          <Sparkline points={points} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900">Встречи</h2>
            <span className="text-xs text-slate-400">счёт — в пользу победителей</span>
          </div>
          <Card className="divide-y divide-slate-100">
            {ownMatches.length === 0 ? (
              <p className="px-4 py-6 text-sm text-slate-500">Пока ни одной встречи.</p>
            ) : null}
            {[...ownMatches].reverse().map((match) => {
              const isSideA = match.sideA.includes(player.id);
              const side = isSideA ? match.sideA : match.sideB;
              const otherSide = isSideA ? match.sideB : match.sideA;
              const partner = side.find((member) => member !== player.id);
              const won = match.winner === (isSideA ? "A" : "B");
              const delta = table.matches[match.id];
              const training = trainings.get(match.trainingId);
              return (
                <div key={match.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3">
                  <div className="min-w-0">
                    <div className="text-sm">
                      <span className="text-slate-400">
                        {training ? formatShortDate(training.date) : ""}
                      </span>{" "}
                      <span className="font-medium">{partner ? names.get(partner) : "—"}</span>{" "}
                      <span className="text-slate-500">против</span>{" "}
                      <span>{otherSide.map((member) => names.get(member)).join(", ")}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                      <span className={won ? "text-emerald-600" : "text-rose-600"}>
                        {won ? "победа" : "поражение"}
                      </span>
                      {match.score ? <span className="tabular-nums">{match.score}</span> : null}
                      {delta?.silent ? <SilentBadge /> : null}
                    </div>
                  </div>
                  <Delta value={delta?.byPlayer[player.id] ?? 0} className="text-sm" />
                </div>
              );
            })}
          </Card>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-semibold text-slate-900">История рейтинга</h2>
          <Card className="divide-y divide-slate-100">
            {history.length === 0 ? (
              <p className="px-4 py-6 text-sm text-slate-500">Изменений пока нет.</p>
            ) : null}
            {[...history].reverse().map((point) => (
              <div key={point.trainingId} className="flex items-center justify-between px-4 py-2.5 text-sm">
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
      </div>
    </div>
  );
}