import { useMemo, useState } from "react";
import { compute } from "@michrating/domain";
import { AppContext } from "./app-context";
import type { Role } from "./app-context";
import { Layout } from "./components/Layout";
import { useRoute } from "./router";
import type { AppData } from "./storage";
import { loadData, resetData, saveData } from "./storage";
import { PlayerScreen } from "./screens/Player";
import { PlayersScreen } from "./screens/Players";
import { RatingScreen } from "./screens/Rating";
import { TrainingScreen } from "./screens/Training";
import { TrainingsScreen } from "./screens/Trainings";

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const [role, setRole] = useState<Role>("member");

  const table = useMemo(() => compute(data.players, data.trainings, data.matches), [data]);

  const value = useMemo(
    () => ({
      data,
      table,
      role,
      setRole,
      update: (updater: (prev: AppData) => AppData) => setData((prev) => saveData(updater(prev))),
      replace: (next: AppData) => setData(saveData(next)),
      reset: () => setData(resetData()),
    }),
    [data, table, role],
  );

  return (
    <AppContext.Provider value={value}>
      <Layout>
        <Screen />
      </Layout>
    </AppContext.Provider>
  );
}

function Screen() {
  const route = useRoute();

  switch (route.name) {
    case "player":
      return <PlayerScreen id={route.id} />;
    case "trainings":
      return <TrainingsScreen />;
    case "training":
      return <TrainingScreen id={route.id} />;
    case "players":
      return <PlayersScreen />;
    default:
      return <RatingScreen />;
  }
}