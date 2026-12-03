import { useState } from "react";
import { formatDate } from "@michrating/domain";
import { useApp } from "../app-context";
import { buttonGhost, buttonPrimary, Card, inputClass, labelClass, PageTitle, SilentBadge } from "../components/ui";
import { href } from "../router";

function TrainingForm({ onDone }: { onDone: () => void }) {
  const { update } = useApp();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  function submit() {
    if (!date) return;
    update((prev) => ({
      ...prev,
      trainings: [
        ...prev.trainings,
        {
          id: crypto.randomUUID(),
          date,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
    onDone();
  }

  return (
    <form
      className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-300 bg-white p-4 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div>
        <label className={labelClass} htmlFor="training-date">
          Дата тренировки
        </label>
        <input
          id="training-date"
          type="date"
          className={inputClass}
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
      </div>
      <div className="flex items-center gap-2">
        <button type="submit" className={buttonPrimary} disabled={!date}>
          Создать
        </button>
        <button type="button" className={buttonGhost} onClick={onDone}>
          Отмена
        </button>
      </div>
    </form>
  );
}

export function TrainingsScreen() {
  const { table, role } = useApp();
  const [creating, setCreating] = useState(false);

  const trainings = [...table.trainings].reverse();
  const isAdmin = role === "admin";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <PageTitle
          eyebrow="MichSport:Среда"
          title="Тренировки"
          description="Все встречи вечера считаются от рейтингов на его начало, затем дельты применяются разом."
        />
        {isAdmin && !creating ? (
          <button type="button" className={buttonPrimary} onClick={() => setCreating(true)}>
            Новая тренировка
          </button>
        ) : null}
      </div>

      {creating ? (
        <div className="mb-4">
          <TrainingForm onDone={() => setCreating(false)} />
        </div>
      ) : null}

      <Card className="divide-y divide-slate-100">
        {trainings.length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-500">Тренировок пока нет.</p>
        ) : null}
        {trainings.map((training) => (
          <a
            key={training.trainingId}
            href={href("trainings", training.trainingId)}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 transition hover:bg-slate-50"
          >
            <div>
              <div className="font-medium">{formatDate(training.date)}</div>
              <div className="mt-0.5 text-xs text-slate-500">
                {training.matches} встреч · {training.progress.length} игроков
                {training.silentMatches > 0 ? (
                  <span className="ml-2 inline-flex items-center gap-1">
                    <SilentBadge /> {training.silentMatches}
                  </span>
                ) : null}
              </div>
            </div>
            <span className="text-sm text-slate-400">→</span>
          </a>
        ))}
      </Card>
    </div>
  );
}