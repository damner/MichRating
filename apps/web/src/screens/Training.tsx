import { useState } from "react";
import { formatDate } from "@michrating/domain";
import { useApp } from "../app-context";
import { MatchForm } from "../components/MatchForm";
import { buttonDanger, buttonGhost, buttonPrimary, buttonSmall, Card, Delta, PageTitle, SilentBadge } from "../components/ui";
import { href } from "../router";

export function TrainingScreen({ id }: { id: string }) {
  const { data, table, role, update } = useApp();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const training = data.trainings.find((item) => item.id === id);
  if (!training) {
    return (
      <div>
        <PageTitle title="Тренировка не найдена" />
        <a href={href("trainings")} className={buttonGhost}>
          К тренировкам
        </a>
      </div>
    );
  }

  const result = table.trainings.find((item) => item.trainingId === id);
  const matches = data.matches.filter((match) => match.trainingId === id);
  const names = new Map(data.players.map((player) => [player.id, player.name]));
  const isAdmin = role === "admin";

  function removeMatch(matchId: string) {
    if (!confirm("Удалить встречу? Рейтинг пересчитается.")) return;
    update((prev) => ({ ...prev, matches: prev.matches.filter((match) => match.id !== matchId) }));
  }

  function removeTraining() {
    if (!confirm("Удалить тренировку вместе со всеми встречами?")) return;
    update((prev) => ({
      ...prev,
      trainings: prev.trainings.filter((item) => item.id !== id),
      matches: prev.matches.filter((match) => match.trainingId !== id),
    }));
    window.location.hash = href("trainings");
  }

  return (
    <div>
      <a href={href("trainings")} className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-900">
        ← Тренировки
      </a>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{formatDate(training.date)}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {matches.length} встреч
            {result && result.silentMatches > 0 ? ` · ${result.silentMatches} вхолостую` : ""} ·
            счёт указан в пользу победителей
          </p>
        </div>
        {isAdmin ? (
          <div className="flex items-center gap-1">
            <button type="button" className={buttonPrimary} onClick={() => setAdding(true)}>
              Добавить встречу
            </button>
            <button type="button" className={buttonDanger} onClick={removeTraining}>
              Удалить тренировку
            </button>
          </div>
        ) : null}
      </div>

      {adding && isAdmin ? (
        <div className="mb-4">
          <MatchForm trainingId={training.id} onDone={() => setAdding(false)} />
        </div>
      ) : null}

      <Card className="divide-y divide-slate-100">
        {matches.length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-500">Встреч пока нет.</p>
        ) : null}
        {matches.map((match) => {
          const delta = table.matches[match.id];
          const editing = editingId === match.id;
          return (
            <div key={match.id} className="px-4 py-3">
              {editing ? (
                <MatchForm trainingId={training.id} existing={match} onDone={() => setEditingId(null)} />
              ) : (
                <div className="flex items-start justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span
                        className={`text-sm ${
                          match.winner === "A" ? "font-semibold" : "text-slate-600"
                        }`}
                      >
                        {match.sideA.map((playerId) => names.get(playerId)).join(" / ")}
                      </span>
                      {delta?.silent ? null : (
                        <Delta value={delta?.byPlayer[match.sideA[0]] ?? 0} className="text-xs" />
                      )}
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <span
                        className={`text-sm ${
                          match.winner === "B" ? "font-semibold" : "text-slate-600"
                        }`}
                      >
                        {match.sideB.map((playerId) => names.get(playerId)).join(" / ")}
                      </span>
                      {delta?.silent ? null : (
                        <Delta value={delta?.byPlayer[match.sideB[0]] ?? 0} className="text-xs" />
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
                      <span className="tabular-nums">{match.score ?? "без счёта"}</span>
                      {delta?.silent ? <SilentBadge /> : null}
                    </div>
                  </div>

                  {isAdmin ? (
                    <div className="flex shrink-0 flex-col items-end">
                      <button type="button" className={buttonSmall} onClick={() => setEditingId(match.id)}>
                        изменить
                      </button>
                      <button type="button" className={buttonDanger} onClick={() => removeMatch(match.id)}>
                        удалить
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}