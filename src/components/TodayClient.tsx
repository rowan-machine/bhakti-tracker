"use client";

import { useState, useMemo } from "react";
import { CycleInfo } from "@/lib/cycle";
import { DailyCheckin } from "@/lib/notion/types";
import { ReadingSession } from "@/lib/notion/reading";
import { ACTIVITY_PRESETS } from "@/config/activityPresets";

export interface TodayData {
  date: string;
  cycle: CycleInfo;
  daily: DailyCheckin | null;
  reading: ReadingSession[];
  activities: { id: string; activityType: string; minutes: number }[];
  frictionOptions: string[];
  isWorkday: boolean;
}

type SavingState = { state: "idle" } | { state: "saving" } | { state: "saved" } | { state: "error"; message: string };

export default function TodayClient({ data }: { data: TodayData }) {
  const [active, setActive] = useState<string | null>(null);
  const [daily, setDaily] = useState(data.daily);

  const completed = useMemo(() => new Set(daily?.completedMoments ?? []), [daily]);
  const [morning, setMorning] = useState({
    japaRounds: data.daily?.values?.["Japa Rounds"] as number | undefined,
    japaAttention: data.daily?.values?.["Japa Attention"] as string | undefined,
    morningProgram: data.daily?.values?.["Morning Program"] as string | undefined,
    sleepHours: data.daily?.values?.["Sleep Hours"] as number | undefined,
  });

  const [work, setWork] = useState({
    workContext: (data.daily?.values?.["Work Context"] as string) ?? (data.isWorkday ? "Workday" : "Weekend"),
    dutyStewardship: data.daily?.values?.["Duty Stewardship"] as number | undefined,
    offering: data.daily?.values?.["Offering & Remembrance"] as number | undefined,
    equanimity: data.daily?.values?.["Equanimity"] as number | undefined,
  });

  const [reading, setReading] = useState({
    śāstraQuality: data.daily?.values?.["Śāstra Quality"] as number | undefined,
    śāstraLoad: data.daily?.values?.["Śāstra Load"] as string | undefined,
  });

  const [evening, setEvening] = useState({
    energy: data.daily?.values?.["Energy"] as number | undefined,
    overwhelm: data.daily?.values?.["Overwhelm"] as number | undefined,
    recovery: data.daily?.values?.["Recovery"] as number | undefined,
    mainFriction: (data.daily?.values?.["Main Friction"] as string[]) ?? [],
    notes: data.daily?.values?.["Notes"] as string | undefined,
  });

  const [activity, setActivity] = useState({
    preset: "",
    domain: "",
    activityType: "",
    minutes: 0,
    location: "",
    planned: true,
    presence: undefined as number | undefined,
    energyEffect: undefined as number | undefined,
  });

  const [saveStatus, setSaveStatus] = useState<SavingState>({ state: "idle" });
  const [activityStatus, setActivityStatus] = useState<SavingState>({ state: "idle" });

  async function saveMoment(moment: string, values: Record<string, unknown>) {
    setSaveStatus({ state: "saving" });
    try {
      const res = await fetch("/api/daily", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: data.date, moment, values }),
      });
      const json = await res.json().catch(() => ({ error: "Network error" }));
      if (!res.ok) throw new Error(json.error || "Failed to save");
      setDaily(json.checkin);
      setSaveStatus({ state: "saved" });
    } catch (err) {
      setSaveStatus({ state: "error", message: err instanceof Error ? err.message : "Failed to save" });
    }
  }

  async function saveActivity() {
    setActivityStatus({ state: "saving" });
    const clientSaveToken = crypto.randomUUID();
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...activity, date: data.date, clientSaveToken }),
      });
      const json = await res.json().catch(() => ({ error: "Network error" }));
      if (!res.ok) throw new Error(json.error || "Failed to save");
      setActivityStatus({ state: "saved" });
    } catch (err) {
      setActivityStatus({ state: "error", message: err instanceof Error ? err.message : "Failed to save" });
    }
  }

  const ratings = [1, 2, 3, 4, 5];

  return (
    <main className="max-w-md mx-auto p-4 pb-24 space-y-4">
      <header className="text-center space-y-1 py-4">
        <p className="text-sm uppercase tracking-wide text-stone-500 dark:text-stone-400">
          {data.date}
        </p>
        <h1 className="text-2xl font-semibold text-emerald-900 dark:text-emerald-100">
          Bhakti Balance
        </h1>
        <p className="text-sm text-stone-600 dark:text-stone-300">
          Cycle {data.cycle.cycleNumber}, Day {data.cycle.cycleDay} —{" "}
          <span className={data.cycle.phase === "ON" ? "text-emerald-700" : "text-amber-700"}>
            {data.cycle.phase}
          </span>
        </p>
        <p className="text-sm text-stone-500">
          {daily ? `${daily.completedMoments.length} of 4 moments recorded` : "No moments yet"}
        </p>
      </header>

      <section className="space-y-2">
        <MomentButton
          name="Morning"
          done={completed.has("Morning")}
          onClick={() => setActive("Morning")}
        />
        {active === "Morning" && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl p-4 space-y-4 border border-stone-200 dark:border-stone-800">
            <StepperField
              label="Japa rounds"
              value={morning.japaRounds ?? 0}
              onChange={(v) => setMorning({ ...morning, japaRounds: v })}
              shortcut={16}
            />
            <SelectField
              label="Japa attention"
              options={["1 Mechanical", "2 Frequently distracted", "3 Mixed but steady", "4 Sustained attention", "5 Deeply attentive"]}
              value={morning.japaAttention}
              onChange={(v) => setMorning({ ...morning, japaAttention: v })}
            />
            <SelectField
              label="Morning program"
              options={["Full", "Partial", "Home program", "Missed", "Not applicable"]}
              value={morning.morningProgram}
              onChange={(v) => setMorning({ ...morning, morningProgram: v })}
            />
            <NumberField
              label="Sleep hours"
              value={morning.sleepHours}
              onChange={(v) => setMorning({ ...morning, sleepHours: v })}
            />
            <SaveButton onClick={() =>
              saveMoment("Morning", {
                "Japa Rounds": morning.japaRounds,
                "Japa Attention": morning.japaAttention ? Number.parseInt(morning.japaAttention) : undefined,
                "Morning Program": morning.morningProgram,
                "Sleep Hours": morning.sleepHours,
              })
            } status={saveStatus} />
          </div>
        )}

        {data.isWorkday && (
          <MomentButton
            name="Work"
            done={completed.has("Work")}
            onClick={() => setActive("Work")}
          />
        )}
        {active === "Work" && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl p-4 space-y-4 border border-stone-200 dark:border-stone-800">
            <SelectField
              label="Work context"
              options={["Workday", "Day off", "Leave or holiday", "Weekend"]}
              value={work.workContext}
              onChange={(v) => setWork({ ...work, workContext: v })}
            />
            {work.workContext === "Workday" && (
              <>
                <RatingField label="Duty Stewardship" value={work.dutyStewardship} onChange={(v) => setWork({ ...work, dutyStewardship: v })} />
                <RatingField label="Offering & Remembrance" value={work.offering} onChange={(v) => setWork({ ...work, offering: v })} />
                <RatingField label="Equanimity" value={work.equanimity} onChange={(v) => setWork({ ...work, equanimity: v })} />
              </>
            )}
            <SaveButton onClick={() =>
              saveMoment("Work", {
                "Work Context": work.workContext,
                "Duty Stewardship": work.dutyStewardship,
                "Offering & Remembrance": work.offering,
                "Equanimity": work.equanimity,
              })
            } status={saveStatus} />
          </div>
        )}

        <MomentButton
          name="Reading"
          done={completed.has("Reading")}
          status={data.cycle.phase === "REST" && data.reading.length === 0 ? "Optional today" : undefined}
          onClick={() => setActive("Reading")}
        />
        {active === "Reading" && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl p-4 space-y-4 border border-stone-200 dark:border-stone-800">
            {data.reading.length > 0 ? (
              <div className="text-sm text-stone-600 dark:text-stone-400 space-y-1">
                {data.reading.map((r) => (
                  <p key={r.id}>
                    {r.book}: {r.minutes} min{r.pages ? `, ${r.pages} pages` : ""}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-sm text-stone-500">No reading sessions found.</p>
            )}
            <RatingField label="Śāstra quality" value={reading.śāstraQuality} onChange={(v) => setReading({ ...reading, śāstraQuality: v })} />
            <SelectField
              label="Śāstra load"
              options={["None", "Light", "Normal", "Heavy", "Very heavy"]}
              value={reading.śāstraLoad}
              onChange={(v) => setReading({ ...reading, śāstraLoad: v })}
            />
            <SaveButton onClick={() =>
              saveMoment("Reading", {
                "Śāstra Quality": reading.śāstraQuality,
                "Śāstra Load": reading.śāstraLoad,
              })
            } status={saveStatus} />
          </div>
        )}

        <MomentButton
          name="Evening"
          done={completed.has("Evening")}
          onClick={() => setActive("Evening")}
        />
        {active === "Evening" && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl p-4 space-y-4 border border-stone-200 dark:border-stone-800">
            <RatingField label="Energy" value={evening.energy} onChange={(v) => setEvening({ ...evening, energy: v })} />
            <RatingField label="Overwhelm" value={evening.overwhelm} onChange={(v) => setEvening({ ...evening, overwhelm: v })} />
            <RatingField label="Recovery" value={evening.recovery} onChange={(v) => setEvening({ ...evening, recovery: v })} />
            <MultiField
              label="Main friction"
              options={data.frictionOptions}
              values={evening.mainFriction}
              onChange={(v) => setEvening({ ...evening, mainFriction: v })}
            />
            <details className="group">
              <summary className="text-sm text-stone-600 dark:text-stone-400 cursor-pointer">Notes</summary>
              <textarea
                value={evening.notes ?? ""}
                onChange={(e) => setEvening({ ...evening, notes: e.target.value })}
                rows={3}
                className="w-full mt-2 p-3 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950"
              />
            </details>
            <SaveButton onClick={() =>
              saveMoment("Evening", {
                "Energy": evening.energy,
                "Overwhelm": evening.overwhelm,
                "Recovery": evening.recovery,
                "Main Friction": evening.mainFriction,
                "Notes": evening.notes,
              })
            } status={saveStatus} />
          </div>
        )}

        <button
          onClick={() => setActive(active === "Activity" ? null : "Activity")}
          className="w-full min-h-11 text-left px-4 py-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 text-stone-800 dark:text-stone-200"
        >
          Log service / activity
        </button>
        {active === "Activity" && (
          <div className="bg-white dark:bg-stone-900 rounded-2xl p-4 space-y-3 border border-stone-200 dark:border-stone-800">
            <div className="grid grid-cols-2 gap-2">
              {ACTIVITY_PRESETS.map((p) => (
                <button
                  key={p.name}
                  onClick={() =>
                    setActivity({ ...activity, preset: p.name, domain: p.domain, activityType: p.activityType, minutes: p.minutes, location: p.location, planned: p.planned })
                  }
                  className={`p-2 rounded-xl text-sm border ${activity.preset === p.name ? "bg-emerald-100 border-emerald-500 dark:bg-emerald-900" : "border-stone-200 dark:border-stone-800"}`}
                >
                  {p.name}
                </button>
              ))}
            </div>
            {activity.preset && (
              <>
                <p className="text-sm font-medium text-stone-700 dark:text-stone-300">{activity.activityType}</p>
                <NumberField label="Minutes" value={activity.minutes} onChange={(v) => setActivity({ ...activity, minutes: v ?? 0 })} />
                <RatingField label="Presence" value={activity.presence} onChange={(v) => setActivity({ ...activity, presence: v })} />
                <RatingField label="Energy effect" value={activity.energyEffect} onChange={(v) => setActivity({ ...activity, energyEffect: v })} />
                <SaveButton onClick={saveActivity} status={activityStatus} />
              </>
            )}
          </div>
        )}
      </section>

      {data.activities.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-stone-500 uppercase tracking-wide mb-2">Logged today</h2>
          <ul className="space-y-1">
            {data.activities.map((a) => (
              <li key={a.id} className="text-sm text-stone-700 dark:text-stone-300">
                {a.activityType} — {a.minutes} min
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

function MomentButton({ name, done, onClick, status }: { name: string; done: boolean; onClick: () => void; status?: string }) {
  return (
    <button
      onClick={onClick}
      className={`w-full min-h-14 flex items-center justify-between px-4 py-3 rounded-2xl border text-left transition-colors ${
        done
          ? "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900"
          : "bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800"
      }`}
    >
      <span className="font-medium">{name}</span>
      <span className={`text-sm ${done ? "text-emerald-700" : "text-stone-500"}`}>{status ?? (done ? "Saved" : "Not yet recorded")}</span>
    </button>
  );
}

function StepperField({ label, value, onChange, shortcut }: { label: string; value: number; onChange: (n: number) => void; shortcut: number }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium">{label}</label>
        <div className="flex items-center gap-2">
          <button onClick={() => onChange(Math.max(0, value - 1))} className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-stone-800">-</button>
          <span className="w-10 text-center font-medium">{value}</span>
          <button onClick={() => onChange(value + 1)} className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-stone-800">+</button>
          <button onClick={() => onChange(shortcut)} className="px-3 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-100 font-medium">
            {shortcut}
          </button>
        </div>
      </div>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value?: number; onChange: (n: number | undefined) => void }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input
        type="number"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        className="w-full mt-1 min-h-11 px-3 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950"
      />
    </label>
  );
}

function SelectField({ label, options, value, onChange }: { label: string; options: string[]; value?: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <select
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full mt-1 min-h-11 px-3 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950"
      >
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

function RatingField({ label, value, onChange }: { label: string; value?: number; onChange: (n: number | undefined) => void }) {
  const ratings = [1, 2, 3, 4, 5];
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex gap-2">
        {ratings.map((r) => (
          <button
            key={r}
            onClick={() => onChange(r)}
            className={`w-11 h-11 rounded-xl border ${value === r ? "bg-emerald-700 text-white border-emerald-700" : "bg-stone-100 dark:bg-stone-800 border-stone-200 dark:border-stone-700"}`}
          >
            {r}
          </button>
        ))}
      </div>
    </div>
  );
}

function MultiField({ label, options, values, onChange }: { label: string; options: string[]; values: string[]; onChange: (v: string[]) => void }) {
  function toggle(v: string) {
    if (values.includes(v)) onChange(values.filter((x) => x !== v));
    else onChange([...values, v]);
  }
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => toggle(o)}
            className={`px-3 py-2 rounded-xl text-sm border ${values.includes(o) ? "bg-emerald-100 border-emerald-500 dark:bg-emerald-900" : "border-stone-200 dark:border-stone-800"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function SaveButton({ onClick, status }: { onClick: () => void; status: SavingState }) {
  return (
    <div className="space-y-2">
      <button
        onClick={onClick}
        disabled={status.state === "saving"}
        className="w-full min-h-11 px-4 py-3 rounded-xl bg-emerald-800 text-white font-medium active:bg-emerald-900 disabled:opacity-50"
      >
        {status.state === "saving" ? "Saving…" : "Save"}
      </button>
      {status.state === "saved" && <p className="text-center text-sm text-emerald-700 dark:text-emerald-300">Saved</p>}
      {status.state === "error" && <p className="text-center text-sm text-amber-700 dark:text-amber-300" role="alert">{status.message}</p>}
    </div>
  );
}
