import { useState } from "react";
import type { Player } from "@michrating/domain";
import { useApp } from "../app-context";
import { buttonDanger, buttonGhost, buttonPrimary, buttonSmall, Card, inputClass, labelClass, PageTitle } from "../components/ui";
import { href } from "../router";

function PlayerForm({ existing, onDone }: { existing?: Player; onDone: () => void }) {
  const { update } = useApp();
  const [name, setName] = useState(existing?.name ?? "");
  const [rating, setRating] = useState(String(existing?.startRating ?? 250));
  const [active, setActive] = useState(existing?.active ?? true);

  const ratingNumber = Number(rating.replace(",", "."));
  const valid = name.trim().length > 0 && Number.isFinite(ratingNumber) && ratingNumber >= 1;

  function submit() {
    if (!valid) return;
    const player: Player = {
      id: existing?.id ?? crypto.randomUUID(),
      name: name.trim(),
      startRating: ratingNumber,
      active,
    };
    update((prev) => ({
      ...prev,
      players: existing
        ? prev.players.map((item) => (item.id === player.id ? player : item))
        : [...prev.players, player],
    }));
    onDone();
  }

  return (
    <form
      className="grid gap-3 rounded-xl border border-slate-300 bg-white p-4 shadow-sm sm:grid-cols-[1fr_140px_auto_auto]"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div>
        <label className={labelClass} htmlFor="player-name">
          Имя
        </label>
        <input
          id="player-name"
          className={inputClass}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Андрей М"
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="player-rating">
          Стартовый рейтинг
        </label>
        <input
          id="player-rating"
          className={inputClass}
          inputMode="decimal"
          value={rating}
          onChange={(event) => setRating(event.target.value)}
        />
      </div>
      <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-600">
        <input
          type="checkbox"
          className="size-4 rounded border-slate-300"
          checked={active}
          onChange={(event) => setActive(event.target.checked)}
        />
        активен
      </label>
      <div className="flex items-end gap-2 pb-1">
        <button type="submit" className={buttonPrimary} disabled={!valid}>
          {existing ? "Сохранить" : "Добавить"}
        </button>
        <button type="button" className={buttonGhost} onClick={onDone}>
          Отмена
        </button>
      </div>
    </form>
  );
}

export function PlayersScreen() {
  const { data, table, role, update } = useApp();
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  if (role !== "admin") {
    return (
      <div>
        <PageTitle title="Только для админа" description="Переключите роль в шапке на «Админ»." />
        <a href={href()} className={buttonGhost}>
          К рейтингу
        </a>
      </div>
    );
  }

  const players = [...data.players].sort((a, b) => a.name.localeCompare(b.name, "ru"));

  function toggleActive(player: Player) {
    update((prev) => ({
      ...prev,
      players: prev.players.map((item) =>
        item.id === player.id ? { ...item, active: !item.active } : item,
      ),
    }));
  }

  function removePlayer(player: Player) {
    const played = data.matches.some(
      (match) => match.sideA.includes(player.id) || match.sideB.includes(player.id),
    );
    if (played) {
      alert("У игрока есть встречи. Вместо удаления выключите активность.");
      return;
    }
    if (!confirm(`Удалить игрока ${player.name}?`)) return;
    update((prev) => ({ ...prev, players: prev.players.filter((item) => item.id !== player.id) }));
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <PageTitle
          title="Игроки"
          description="Стартовый рейтинг — оценка уровня до первой встречи. Его изменение пересчитывает всю историю."
        />
        {!creating ? (
          <button type="button" className={buttonPrimary} onClick={() => setCreating(true)}>
            Добавить игрока
          </button>
        ) : null}
      </div>

      {creating ? (
        <div className="mb-4">
          <PlayerForm onDone={() => setCreating(false)} />
        </div>
      ) : null}

      <Card className="divide-y divide-slate-100">
        {players.map((player) => {
          const standing = table.players[player.id];
          return (
            <div key={player.id} className="px-4 py-3">
              {editingId === player.id ? (
                <PlayerForm existing={player} onDone={() => setEditingId(null)} />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <a href={href("player", player.id)} className="font-medium hover:underline">
                        {player.name}
                      </a>
                      {player.active ? null : (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500">
                          неактивен
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      старт {Math.round(player.startRating)} · сейчас{" "}
                      {Math.round(standing?.rating ?? player.startRating)} · встреч{" "}
                      {standing?.matches ?? 0}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button type="button" className={buttonSmall} onClick={() => setEditingId(player.id)}>
                      изменить
                    </button>
                    <button type="button" className={buttonSmall} onClick={() => toggleActive(player)}>
                      {player.active ? "выключить" : "включить"}
                    </button>
                    <button type="button" className={buttonDanger} onClick={() => removePlayer(player)}>
                      удалить
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}