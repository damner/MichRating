import type { ReactNode } from "react";
import { useApp } from "../app-context";
import { href, useRoute } from "../router";
import { cx } from "./ui";

const navItems = [
  { key: "rating", title: "Рейтинг", to: href() },
  { key: "trainings", title: "Тренировки", to: href("trainings") },
] as const;

export function Layout({ children }: { children: ReactNode }) {
  const { role, setRole, reset } = useApp();
  const route = useRoute();

  const activeNav =
    route.name === "training" ? "trainings" : route.name === "player" ? "rating" : route.name;

  function handleReset() {
    if (confirm("Сбросить все данные к демо-снимку? Правки пропадут.")) {
      reset();
    }
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <a href={href()} className="text-sm font-semibold tracking-tight text-slate-900">
              MichSport<span className="text-slate-400">:</span>Среда
            </a>
            <span className="hidden text-xs text-slate-400 sm:inline">рейтинг секции</span>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <a
                key={item.key}
                href={item.to}
                className={cx(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                  activeNav === item.key
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100",
                )}
              >
                {item.title}
              </a>
            ))}
            {role === "admin" ? (
              <a
                href={href("players")}
                className={cx(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                  activeNav === "players"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100",
                )}
              >
                Игроки
              </a>
            ) : null}
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setRole("member")}
                className={cx(
                  "rounded-md px-2.5 py-1 transition",
                  role === "member" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500",
                )}
              >
                Участник
              </button>
              <button
                type="button"
                onClick={() => setRole("admin")}
                className={cx(
                  "rounded-md px-2.5 py-1 transition",
                  role === "admin" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500",
                )}
              >
                Админ
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="rounded-md px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              Сброс
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">{children}</main>

      <footer className="mx-auto max-w-5xl px-4 pb-10 text-xs text-slate-400">
        Демо: данные хранятся в этом браузере, правки видны только вам.
      </footer>
    </div>
  );
}
