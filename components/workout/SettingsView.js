"use client";

import { useRef, useState } from "react";
import styles from "./workout.module.css";
import { isIOS } from "./PhoneTools";
import { IS_ARTIFACT } from "@/lib/workout/env";
import { DAY_NAMES, LIFTS, PLAN_VERSION, TRAINING_MODES, convertUnits, isProgressive, migratePlan } from "@/lib/workout/program";

const NUMBER_FIELDS = [
  { key: "bodyWeight", label: "Your body weight (for calorie estimates)", unit: true },
  { key: "startingTop", label: "Squat starting top-set weight", unit: true },
  { key: "deadliftStartingTop", label: "Deadlift starting top-set weight", unit: true },
  { key: "barWeight", label: "Empty bar weight", unit: true },
  { key: "increment", label: "Progression step (and plate rounding)", unit: true },
  { key: "startPct", label: "First pyramid set (% of top set)", suffix: "%", daily: true },
  { key: "lightPct", label: "Light day weight (% of last top set)", suffix: "%", daily: true },
  { key: "lightSets", label: "Light day sets", daily: true },
  { key: "lightReps", label: "Light day reps", daily: true },
  { key: "overloadSets", label: "Working sets", progressive: true },
  { key: "overloadReps", label: "Reps per set", progressive: true },
  { key: "restSeconds", label: "Rest timer after a set (0 = off)", suffix: "s" },
  { key: "squatRestSeconds", label: "Rest timer after a squat set", suffix: "s" },
];

export default function SettingsView({ state, update, reset, installer }) {
  const { settings } = state;
  const fileRef = useRef(null);
  const [msg, setMsg] = useState("");

  const set = (key, value) => update((s) => ({ ...s, settings: { ...s.settings, [key]: value } }));
  const progressive = isProgressive(settings);
  const mode = settings.trainingMode ?? "bikini"; // bikini, daily or progressive
  const dayKey = (lift) => (lift === "deadlift" ? "deadliftDays" : "squatDays");
  const toggleDay = (lift, wd) => {
    const cur = settings[dayKey(lift)] ?? [];
    set(dayKey(lift), cur.includes(wd) ? cur.filter((d) => d !== wd) : [...cur, wd].sort());
  };

  const exportData = async () => {
    const filename = `sculpt-backup-${new Date().toISOString().slice(0, 10)}.json`;
    if (IS_ARTIFACT) {
      // Inside Claude the page can't download by itself: the viewer confirms the save.
      const downloads = await window.claude?.use?.("downloads");
      if (!downloads) return setMsg("Saving files isn't available here. Your log is already saved to your Claude account.");
      try {
        await downloads.save({ filename, data: JSON.stringify(state, null, 2) });
        setMsg("Backup saved.");
      } catch (e) {
        if (e?.code !== "declined") setMsg("The backup couldn't be saved. Try again in a moment.");
      }
      return;
    }
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Merges a backup (or a log exported from another app): new days are added; on a day that
  // exists in both, exercises only in the file are added and logged sets here are never
  // overwritten. Weights are converted if the file uses other units.
  const importData = async (file) => {
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data !== "object" || !data.logs) throw new Error("bad file");
      const fileUnits = data.settings?.units ?? data.units ?? settings.units;
      const incoming = convertUnits({ settings: { ...settings, units: fileUnits }, logs: data.logs }, settings.units).logs;
      const added = Object.keys(incoming).filter((k) => !state.logs[k]);
      const merged = Object.keys(incoming).filter((k) => state.logs[k]);
      const hasDone = (e) => e?.sets?.some((x) => x.done);
      const mergeDay = (mine, theirs) => {
        const exercises = (mine.exercises ?? []).map((e) => {
          const other = (theirs.exercises ?? []).find((x) => x.exId === e.exId);
          return !hasDone(e) && hasDone(other) ? other : e;
        });
        for (const e of theirs.exercises ?? []) if (!exercises.some((x) => x.exId === e.exId)) exercises.push(e);
        return { ...mine, exercises, title: mine.title ?? theirs.title, notes: mine.notes || theirs.notes || "" };
      };
      update((s) => ({
        ...s,
        version: PLAN_VERSION,
        settings: s.settings.lowerNote || !data.settings?.lowerNote ? s.settings : { ...s.settings, lowerNote: data.settings.lowerNote },
        plan: data.plan && Object.keys(s.logs).length === 0 ? migratePlan(data.plan, data.version ?? 1) : s.plan,
        logs: {
          ...incoming,
          ...Object.fromEntries(Object.entries(s.logs).map(([k, d]) => [k, incoming[k] ? mergeDay(d, incoming[k]) : d])),
        },
        custom: [...(s.custom ?? []), ...(data.custom ?? []).filter((c) => !(s.custom ?? []).some((x) => x.id === c.id))],
        milestones: { ...(data.milestones ?? {}), ...(s.milestones ?? {}) },
      }));
      const parts = [
        added.length && `added ${added.length} day${added.length > 1 ? "s" : ""}`,
        merged.length && `merged ${merged.length} existing day${merged.length > 1 ? "s" : ""}`,
      ].filter(Boolean);
      setMsg(parts.length ? `Imported: ${parts.join(", ")}. Sets you'd already logged were kept.` : "That file had no workouts in it.");
    } catch {
      setMsg("That file doesn't look like a workout backup.");
    }
  };

  return (
    <div>
      <section className={styles.card}>
        <div className={styles.label}>Training style</div>
        <div className={styles.segment} role="radiogroup" aria-label="Training style">
          {TRAINING_MODES.map((m) => (
            <button
              key={m.id}
              role="radio"
              aria-checked={mode === m.id}
              className={`${styles.btn} ${styles.btnSmall} ${mode === m.id ? styles.btnPrimary : ""}`}
              onClick={() => set("trainingMode", m.id)}
            >
              {m.short}
            </button>
          ))}
        </div>
        <p style={{ marginTop: 8 }}>{TRAINING_MODES.find((m) => m.id === mode)?.blurb}</p>
        <p style={{ marginTop: 6 }}>You can switch any time; your history stays and the next targets adjust.</p>
        <label className={styles.exMeta} style={{ display: "block", marginTop: 12 }}>
          Reminder on lower-body days (e.g. an injury cue)
          <input
            className={styles.input}
            style={{ width: "100%", marginTop: 4 }}
            value={settings.lowerNote ?? ""}
            placeholder="Optional"
            onChange={(e) => set("lowerNote", e.target.value.slice(0, 200))}
          />
        </label>
      </section>

      {!IS_ARTIFACT && (
        <section className={styles.card}>
          <div className={styles.label}>Put it on your phone</div>
          {installer.installed ? (
            <p style={{ marginTop: 6 }}>Installed — you&apos;re using the home-screen app. It works offline at the gym.</p>
          ) : installer.canInstall ? (
            <>
              <p style={{ marginTop: 6 }}>Add it to your home screen: full screen, its own icon, and it works offline.</p>
              <button className={`${styles.btn} ${styles.btnPrimary}`} style={{ marginTop: 10 }} onClick={installer.install}>
                Install app
              </button>
            </>
          ) : isIOS() ? (
            <ol className={styles.steps}>
              <li>Open this page in Safari.</li>
              <li>
                Tap the <strong>Share</strong> button (square with an arrow).
              </li>
              <li>
                Choose <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
              </li>
            </ol>
          ) : (
            <ol className={styles.steps}>
              <li>Open this page in Chrome.</li>
              <li>
                Tap the <strong>⋮</strong> menu.
              </li>
              <li>
                Choose <strong>Add to Home screen</strong> or <strong>Install app</strong>.
              </li>
            </ol>
          )}
        </section>
      )}

      <section className={styles.card}>
        <div className={styles.label}>Units</div>
        <div className={styles.row} style={{ marginTop: 8 }}>
          {["kg", "lb"].map((u) => (
            <button
              key={u}
              className={`${styles.btn} ${settings.units === u ? styles.btnPrimary : ""}`}
              onClick={() => update((s) => convertUnits(s, u))}
            >
              {u}
            </button>
          ))}
        </div>
        <p style={{ marginTop: 8 }}>
          Switching converts everything: your logged weights, squat target, bar weight (20 kg ⇄ 45 lb) and progression step (2.5 kg ⇄ 5 lb).
        </p>
      </section>

      <section className={styles.card}>
        <div className={styles.label}>
          {progressive
            ? "Main lifts · progressive overload"
            : mode === "bikini"
              ? "Squat & deadlift pyramids (optional add-ons)"
              : "Daily pyramid lifts"}
        </div>
        <ul className={styles.list} style={{ marginTop: 4 }}>
          {progressive &&
            LIFTS.map((l) => (
              <li key={l.key} className={styles.listItem} style={{ flexWrap: "wrap" }}>
                <span className={styles.grow} style={{ fontSize: "0.9rem" }}>
                  {l.name} days
                </span>
                <div className={styles.row} style={{ gap: 4 }} role="group" aria-label={`${l.name} days`}>
                  {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
                    <button
                      key={wd}
                      className={`${styles.btn} ${styles.btnSmall} ${(settings[dayKey(l.key)] ?? []).includes(wd) ? styles.btnPrimary : ""}`}
                      style={{ padding: "6px 8px", minWidth: 0 }}
                      aria-pressed={(settings[dayKey(l.key)] ?? []).includes(wd)}
                      aria-label={DAY_NAMES[wd]}
                      onClick={() => toggleDay(l.key, wd)}
                    >
                      {DAY_NAMES[wd].slice(0, 2)}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          {!progressive && (
            <>
              <li className={styles.listItem}>
                <span className={styles.grow} style={{ fontSize: "0.9rem" }}>
                  Pyramid reps per set
                </span>
                <input
                  className={styles.input}
                  style={{ width: 130, textAlign: "center" }}
                  value={settings.pyramidReps}
                  onChange={(e) => set("pyramidReps", e.target.value)}
                  aria-label="Pyramid reps per set"
                />
              </li>
              {mode === "daily" && (
                <li className={styles.listItem}>
                  <label className={`${styles.toggle} ${styles.grow}`} style={{ fontSize: "0.9rem", color: "var(--text)" }}>
                    <input
                      type="checkbox"
                      checked={settings.dailyDeadlift !== false}
                      onChange={(e) => set("dailyDeadlift", e.target.checked)}
                    />
                    Include the deadlift pyramid every day
                  </label>
                </li>
              )}
            </>
          )}
          {NUMBER_FIELDS.filter((f) => (progressive ? !f.daily : !f.progressive)).map((f) => (
            <li key={f.key} className={styles.listItem}>
              <span className={styles.grow} style={{ fontSize: "0.9rem" }}>
                {f.label}
              </span>
              <input
                className={`${styles.input} ${styles.num}`}
                inputMode="decimal"
                value={settings[f.key]}
                onChange={(e) => {
                  const v = e.target.value;
                  set(f.key, v === "" ? "" : Number(v) || 0);
                }}
                aria-label={f.label}
              />
              <span className={styles.subtitle} style={{ width: 20 }}>
                {f.unit ? settings.units : f.suffix || ""}
              </span>
            </li>
          ))}
        </ul>
        {progressive ? (
          <p style={{ marginTop: 8 }}>
            Every set uses the same weight. Get all {settings.overloadSets} × {settings.overloadReps} and the next session adds one step
            (two for the deadlift). Miss reps and you repeat the weight; miss it 3 sessions in a row and it drops about 10%. Other exercises
            show a 📈 next step too: add reps until every set hits the top of its range, then add weight.
          </p>
        ) : (
          <p style={{ marginTop: 8 }}>
            The squat is a pyramid: the first set is light for the most reps, then every set adds weight and drops reps up to the top set.
            Rate the top set after you finish: RPE 8 or easier → next heavy day adds one step. RPE 9 → repeat the weight. RPE 10 → drop
            about 10% and rebuild.
          </p>
        )}
      </section>

      <section className={styles.card}>
        <div className={styles.label}>Your data</div>
        <p style={{ marginTop: 6 }}>
          {IS_ARTIFACT
            ? "Your log is saved privately to your Claude account and syncs to every device where you open Sculpt. Only you can see it."
            : "Everything is saved in this browser only. Export a backup now and then, especially before clearing your browser or switching phones."}
        </p>
        <div className={styles.row} style={{ marginTop: 10 }}>
          <button className={styles.btn} onClick={exportData}>
            Export backup
          </button>
          <button className={styles.btn} onClick={() => fileRef.current?.click()}>
            Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) importData(e.target.files[0]);
              e.target.value = "";
            }}
          />
          <button
            className={`${styles.btn} ${styles.btnGhost}`}
            onClick={() => {
              if (window.confirm("Delete all logged workouts and reset the plan? This can't be undone.")) {
                reset();
                setMsg("Everything was reset.");
              }
            }}
          >
            Reset everything
          </button>
        </div>
        {msg && <p style={{ marginTop: 8 }}>{msg}</p>}
      </section>

      <p className={styles.note}>
        Exercises, page numbers and form cues are drawn from Frédéric Delavier&apos;s <em>Strength Training Anatomy</em> (Human Kinetics).
        Exercise photos come from the Free Exercise DB (github.com/yuhonas/free-exercise-db). The daily squat follows the idea of Cory
        Gregory&apos;s &quot;Squat Every Day&quot; program: squat every day, pyramiding from light high-rep sets up to a clean heavy top set
        without grinding. The exact numbers here are this app&apos;s defaults, not the official program — tune them to you. This is a
        tracker, not medical advice; stop if something hurts. Version {process.env.NEXT_PUBLIC_APP_VERSION}.
      </p>
    </div>
  );
}
