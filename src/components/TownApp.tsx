"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import TownCanvas from "./TownCanvas";
import HomePanel from "./HomePanel";
import type { TownCitizen } from "@/lib/types";

export default function TownApp() {
  const [citizens, setCitizens] = useState<TownCitizen[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/town")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: { citizens: TownCitizen[] }) => setCitizens(data.citizens))
      .catch((e: Error) => setError(`Couldn't load the town: ${e.message}. Is Postgres running?`));
  }, []);

  const selected = useMemo(
    () => citizens?.find((c) => c.id === selectedId) ?? null,
    [citizens, selectedId],
  );

  const onSelect = useCallback((id: number) => setSelectedId(id), []);

  const onHomeSaved = useCallback((citizenId: number, home: TownCitizen["home"]) => {
    setCitizens((prev) => prev?.map((c) => (c.id === citizenId ? { ...c, home } : c)) ?? prev);
  }, []);

  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <main className="relative min-h-[55vh] flex-1">
        {error && <p className="p-6 text-red-700">{error}</p>}
        {!error && !citizens && <p className="p-6">Building the town…</p>}
        {citizens && citizens.length === 0 && (
          <p className="p-6">No citizens yet. Run <code>npm run db:seed</code>.</p>
        )}
        {citizens && citizens.length > 0 && (
          <TownCanvas citizens={citizens} selectedId={selectedId} onSelect={onSelect} />
        )}
      </main>
      <aside className="w-full shrink-0 overflow-y-auto border-t border-black/10 bg-[var(--panel)] p-5 md:w-80 md:border-l md:border-t-0">
        <h1 className="text-2xl font-bold tracking-tight">Doodletown</h1>
        <p className="mb-4 text-sm opacity-70">
          {citizens ? `${citizens.length} citizens` : "…"} · click a home to visit
        </p>
        {selected ? (
          <HomePanel key={selected.id} citizen={selected} onSaved={onHomeSaved} />
        ) : (
          <p className="text-sm opacity-70">Every viewer gets a home. The longer they&apos;ve been subscribed, the fancier it gets.</p>
        )}
      </aside>
    </div>
  );
}
