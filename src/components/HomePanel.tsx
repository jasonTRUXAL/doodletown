"use client";

import { useState } from "react";
import { MAX_HOME_NAME, nextTier, tierFor } from "@/lib/homes";
import type { TownCitizen } from "@/lib/types";

type Props = {
  citizen: TownCitizen;
  onSaved: (citizenId: number, home: TownCitizen["home"]) => void;
};

export default function HomePanel({ citizen, onSaved }: Props) {
  const tier = tierFor(citizen.subMonths);
  const upcoming = nextTier(citizen.subMonths);
  const [form, setForm] = useState({
    name: citizen.home.name,
    wallColor: citizen.home.wallColor,
    roofColor: citizen.home.roofColor,
    decoration: citizen.home.decoration,
  });
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    const edit: Partial<typeof form> = { name: form.name, wallColor: form.wallColor, decoration: form.decoration };
    if (tier.canRecolorRoof) edit.roofColor = form.roofColor;
    try {
      const res = await fetch(`/api/homes/${citizen.home.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(edit),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      onSaved(citizen.id, data.home);
      setStatus("Saved!");
    } catch (err) {
      setStatus((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <section>
        <h2 className="text-lg font-semibold">{citizen.displayName}</h2>
        <p className="text-sm opacity-70">@{citizen.login}</p>
        <dl className="mt-3 grid grid-cols-2 gap-y-1 text-sm">
          <dt className="opacity-70">Home</dt>
          <dd>{tier.label}</dd>
          <dt className="opacity-70">Subscribed</dt>
          <dd>{citizen.subMonths === 0 ? "No" : `${citizen.subMonths} mo · Tier ${citizen.subTier}`}</dd>
          {citizen.followedAt && (
            <>
              <dt className="opacity-70">Following since</dt>
              <dd>{new Date(citizen.followedAt).toLocaleDateString()}</dd>
            </>
          )}
        </dl>
        {upcoming && (
          <p className="mt-2 text-xs opacity-70">
            {upcoming.minMonths - citizen.subMonths} more month(s) to upgrade to a {upcoming.label}.
          </p>
        )}
      </section>

      <form onSubmit={save} className="space-y-3 rounded-lg border border-black/10 p-3">
        <h3 className="font-semibold">Customize home</h3>
        <p className="text-xs opacity-60">Dev mode: anyone can edit until Twitch login is added.</p>
        <label className="block text-sm">
          Name
          <input
            className="mt-1 w-full rounded border border-black/20 bg-transparent px-2 py-1"
            value={form.name}
            maxLength={MAX_HOME_NAME}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            Walls
            <input type="color" value={form.wallColor} onChange={(e) => setForm({ ...form, wallColor: e.target.value })} />
          </label>
          <label className={`flex items-center gap-2 ${tier.canRecolorRoof ? "" : "opacity-40"}`}>
            Roof
            <input
              type="color"
              value={form.roofColor}
              disabled={!tier.canRecolorRoof}
              onChange={(e) => setForm({ ...form, roofColor: e.target.value })}
            />
          </label>
        </div>
        <label className="block text-sm">
          Decoration
          <select
            className="mt-1 w-full rounded border border-black/20 bg-transparent px-2 py-1"
            value={form.decoration}
            onChange={(e) => setForm({ ...form, decoration: e.target.value })}
          >
            {tier.decorations.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-[#9146ff] px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {status && <p className="text-sm">{status}</p>}
      </form>
    </div>
  );
}
