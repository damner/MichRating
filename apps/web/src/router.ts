import { useEffect, useState } from "react";

export type Route =
  | { name: "rating" }
  | { name: "player"; id: string }
  | { name: "trainings" }
  | { name: "training"; id: string }
  | { name: "players" };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, "").split("?")[0] ?? "";
  const parts = path.split("/").filter(Boolean);
  const [first, second] = parts;
  if (first === "player" && second) return { name: "player", id: second };
  if (first === "trainings" && second) return { name: "training", id: second };
  if (first === "trainings") return { name: "trainings" };
  if (first === "players") return { name: "players" };
  return { name: "rating" };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}

export function href(...parts: Array<string | number>): string {
  return `#/${parts.join("/")}`;
}