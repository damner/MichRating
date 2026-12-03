import { useRef } from "react";
import type { ReactNode } from "react";
import { exportData, parseImportedData } from "../storage";
import { useApp } from "../app-context";
import { href, useRoute } from "../router";
import { buttonGhost, buttonSmall, cx } from "./ui";

const navItems = [
  { key: "rating", title: "Рейтинг", to: href() },
  { key: "trainings", title: "Тренировки", to: href("trainings") },
] as const;

export function Layout({ children }: { children: ReactNode }) {
  const { data, role, setRole, replace, reset } = useApp();
  const route = useRoute();
  const fileInput = useRef<HTMLInputElement>(null);

  const activeNav = route.name === "training" ? "trainings" : route.name === "player" ? "rating" : route.name;

  function handleExport() {
    const blob = new Blob([exportData(data)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `michrating-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleImport(file: File | undefined) {
    if (!file) return;
    try {
      replace(parseImportedData(await file.text()));
    } catch (error) {
      alert(error instanceof Error ? error.message : "Не удалось прочитать файл");
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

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

            <div className="flex items-center gap-0.5">
              <button type="button" className={buttonSmall} onClick={handleExport}>
                Экспорт
              </button>
              <button type="button" className={buttonSmall} onClick={() => fileInput.current?.click()}>
                Импорт
              </button>
              <button type="button" className={cx(buttonSmall, "text-slate-400")} onClick={handleReset}>
                Сброс
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(event) => void handleImport(event.target.files?.[0])}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">{children}</main>

      <footer className="mx-auto max-w-5xl px-4 pb-10 text-xs text-slate-400">
        <p>
          Демо: данные хранятся в этом браузере, правки видны только вам.{" "}
          <button type="button" className={cx(buttonGhost, "px-0 py-0 text-xs")} onClick={handleExport}>
            Выгрузить JSON
          </button>
        </p>
      </footer>
    </div>
  );
}