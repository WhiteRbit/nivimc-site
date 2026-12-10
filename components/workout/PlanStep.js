"use client";

import { useState } from "react";
import styles from "./workout.module.css";
import ExRow from "./ExRow";
import SwapSheet from "./SwapSheet";
import MuscleMap from "./MuscleMap";
import { liftPlan, liftSkipped, nextLiftDay } from "./LiftBlock";
import { ACTIVE_EXERCISES, EXERCISE_BY_ID, searchExercises } from "@/lib/workout/exercises";
import { missingAngles, suggestFor } from "@/lib/workout/angles";
import { REGIONS, musclesFor } from "@/lib/workout/muscles";
import { DAY_NAMES, LIFTS, fromKey, isBikini, isProgressive, shiftDate } from "@/lib/workout/program";
import { newSet } from "@/lib/workout/log";
import { buildWorkout, exerciseMinutes } from "@/lib/workout/builder";
import { bikiniDay, catchUpSession, focusRegions, learnedSession, stageNotes, usualWeekday, weekSessions } from "@/lib/workout/bikini";

// Step 1: daily lifts at the top, then pick muscles on the body and get exercises that
// cover each one from every angle. "Add to today's workout" moves on to step 2.
export default function PlanStep({ state, day, dateKey, edit, setSettings, planned, onUseRoutine, onStart, addCustom }) {
  const [regions, setRegions] = useState([]); // tapped muscles, in tap order
  const [choice, setChoice] = useState({}); // row key → chosen exercise id
  const [switching, setSwitching] = useState(null); // { exId, preferred, onPick } while the switch sheet is open
  const [builtSwap, setBuiltSwap] = useState({}); // built plan: suggested exercise id → switched-to id
  const [on, setOn] = useState({}); // row key → ticked
  const [extra, setExtra] = useState([]); // other exercises ticked from a muscle's full list or the search
  const [query, setQuery] = useState(""); // find an exercise by name
  const units = state.settings.units;
  const progressive = isProgressive(state.settings);
  const bikini = isBikini(state.settings);
  const [showAll, setShowAll] = useState({}); // region → full exercise list open

  const inWorkout = day.exercises.map((e) => e.exId);

  // Bikini Pro plan: today's session leads. Each exercise can be unticked or switched,
  // and "Short on time?" keeps only the first ones that fit.
  // The session can come from another weekday (day.planDay), and once you've logged it,
  // it shows your usual version: the exercises you actually did last time.
  // Today's usual session was trained in the last two days? Do one this week still needs.
  const catchUp = bikini && day.planDay == null && !day.title && !day.exercises.length ? catchUpSession(state.logs, dateKey) : null;
  const planSession = bikini ? bikiniDay(dateKey, day.planDay ?? catchUp?.weekday) : null;
  const [usePlan, setUsePlan] = useState(false); // show the plan's exercises instead of your usual
  const [pickingDay, setPickingDay] = useState(false);
  const learned = planSession ? learnedSession(planSession, state.logs, dateKey, (id) => EXERCISE_BY_ID[id]?.group === "core") : null;
  const session = planSession && learned && !usePlan ? { ...planSession, ex: learned.ex } : planSession;
  const [sessionOff, setSessionOff] = useState({}); // planned exercise id → unticked (true) or ticked (false)
  // Coming back mid-workout to add something: nothing is ticked until you pick it.
  const fresh = day.exercises.length === 0;
  const isOff = (e) => sessionOff[e.planned] ?? !fresh;
  const [sessionSwap, setSessionSwap] = useState({}); // planned exercise id → switched-to id
  const [fit, setFit] = useState(null); // minutes to fit the session into
  // Every exercise of the session; ones already in today's workout (e.g. moved from
  // yesterday) stay listed with a tick so the whole session is visible.
  const sessionAll = (session?.ex ?? []).map((e) => {
    const exId = sessionSwap[e.exId] ?? e.exId;
    return { ...e, planned: e.exId, exId, inWorkout: inWorkout.includes(exId) };
  });
  const sessionRows = sessionAll.filter((e) => !e.inWorkout);
  // Running total of minutes after each exercise.
  const sessionTimes = sessionRows.reduce((acc, e) => [...acc, (acc.at(-1) ?? 0) + exerciseMinutes(state.settings, e.sets)], []);
  const fitTime = sessionTimes.at(-1) ?? 0;
  const sessionFits = sessionTimes.map((t) => !fit || t <= fit);
  const sessionChosen = sessionRows.filter((e, i) => !isOff(e) && sessionFits[i]);
  const fitsFor = (e) => sessionFits[sessionRows.indexOf(e)] ?? true;
  const todayWd = fromKey(dateKey).getDay();
  const [makeUsual, setMakeUsual] = useState(false); // switch-day sheet: keep the swap every week
  const trimSession = Boolean(session && !session.rest && sessionRows.length); // time chips trim the plan

  // Angles the session misses for the muscles it works hardest: suggested, unticked.
  const [gapOn, setGapOn] = useState({}); // angle key → ticked
  const [gapSwap, setGapSwap] = useState({}); // angle key → switched-to id
  const gapSets = session?.ex?.find((e) => e.kind !== "core")?.sets ?? 3;
  const gaps =
    session && !session.rest
      ? missingAngles([...inWorkout, ...sessionChosen.map((e) => e.exId)], {
          regions: focusRegions(session.title),
          avoid: sessionRows.map((e) => e.exId),
          matOnly: /\bmat\b/i.test(session.title),
        }).map((g) => ({ ...g, exId: gapSwap[g.key] ?? g.exId }))
      : [];
  const gapChosen = gaps.filter((g) => gapOn[g.key]);
  const addSession = (d) => {
    for (const e of sessionChosen) {
      if (d.exercises.some((x) => x.exId === e.exId)) continue;
      d.exercises.push({
        exId: e.exId,
        targetSets: e.sets,
        targetReps: e.reps,
        note: e.note,
        sets: Array.from({ length: e.sets }, newSet),
      });
    }
    for (const g of gapChosen) {
      if (d.exercises.some((x) => x.exId === g.exId)) continue;
      d.exercises.push({
        exId: g.exId,
        targetSets: gapSets,
        targetReps: g.angle.reps,
        note: g.angle.label,
        sets: Array.from({ length: gapSets }, newSet),
      });
    }
    if (!d.title && sessionChosen.length) d.title = session.title;
  };
  const rows = suggestFor(regions, inWorkout);
  const pick = (r) => choice[r.key] ?? r.exId;
  const isOn = (r) => (on[r.key] ?? r.on) && Boolean(pick(r));
  const chosen = rows.filter(isOn);
  const picked = new Set([...inWorkout, ...sessionRows.map((e) => e.exId), ...rows.map(pick).filter(Boolean)]);
  // Every other exercise that mainly works the muscle, so nothing is hidden.
  const othersFor = (region) => ACTIVE_EXERCISES.filter((e) => musclesFor(e.id).primary.includes(region) && !picked.has(e.id));
  const extraChosen = extra.filter((id) => !picked.has(id));
  const total = sessionChosen.length + gapChosen.length + chosen.length + extraChosen.length;

  const toggleExtra = (id, v) => setExtra((cur) => (v ? [...cur, id] : cur.filter((x) => x !== id)));
  const found = query.trim() ? searchExercises(query).filter((e) => !picked.has(e.id)) : []; // already in the workout or suggested above: left out
  const fromSearch = extraChosen.filter((id) => !regions.some((r) => musclesFor(id).primary.includes(r)));

  const toggleRegion = (r) => setRegions((cur) => (cur.includes(r) ? cur.filter((x) => x !== r) : [...cur, r]));

  const lightNow = LIFTS.map((l) => liftPlan(state, day, dateKey, l).isLight).some(Boolean);

  // "Build it for me": fit the session into the minutes available.
  const [minutes, setMinutes] = useState(null);
  const built =
    minutes &&
    buildWorkout({
      settings: state.settings,
      logs: state.logs,
      dateKey,
      regions,
      minutes,
      taken: inWorkout,
      lifts: LIFTS.map((l) => ({
        ...l,
        light: liftPlan(state, day, dateKey, l).isLight,
        skipped: liftSkipped(state, day, l, dateKey),
      })),
    });

  const builtItems = built
    ? built.items.map((it) => ({
        ...it,
        exId: builtSwap[it.exId] ?? it.exId,
        suggested: it.exId,
      }))
    : [];

  const useBuilt = () => {
    edit((d) => {
      for (const key of built.dropped) d[key].skip = true;
      for (const it of builtItems) {
        if (d.exercises.some((e) => e.exId === it.exId)) continue;
        d.exercises.push({
          exId: it.exId,
          targetSets: it.sets,
          targetReps: it.reps,
          sets: Array.from({ length: it.sets }, newSet),
        });
      }
      for (const exId of extraChosen) {
        if (!d.exercises.some((e) => e.exId === exId))
          d.exercises.push({
            exId,
            targetSets: 3,
            targetReps: "10-12",
            sets: [newSet(), newSet(), newSet()],
          });
      }
      if (!d.title) d.title = built.regions.length ? built.regions.map((r) => REGIONS[r]).join(" + ") : "Daily lifts";
      d.plannedMinutes = minutes;
      d.stage = "workout";
    });
    setMinutes(null);
    setRegions([]);
    setBuiltSwap({});
    setExtra([]);
    setQuery("");
    onStart();
  };

  const add = () => {
    edit((d) => {
      addSession(d);
      for (const r of chosen) {
        const exId = pick(r);
        if (d.exercises.some((e) => e.exId === exId)) continue;
        d.exercises.push({
          exId,
          targetSets: 3,
          targetReps: r.angle.reps,
          sets: [newSet(), newSet(), newSet()],
        });
      }
      for (const exId of extraChosen) {
        if (!d.exercises.some((e) => e.exId === exId))
          d.exercises.push({
            exId,
            targetSets: 3,
            targetReps: "10-12",
            sets: [newSet(), newSet(), newSet()],
          });
      }
      if (!d.title && regions.length) d.title = regions.map((r) => REGIONS[r]).join(" + ");
      d.stage = "workout";
    });
    setRegions([]);
    setChoice({});
    setOn({});
    setExtra([]);
    setQuery("");
    setSessionOff({});
    setSessionSwap({});
    setGapOn({});
    setGapSwap({});
    setFit(null);
    onStart();
  };

  const liftSummary = (lift) => {
    const { isLight, target, sets } = liftPlan(state, day, dateKey, lift);
    if (isLight) return `Light · ${sets.length} × ${sets[0].reps} at ${sets[0].weight} ${units}`;
    if (progressive) return `${sets.length} × ${sets[0].reps} at ${target.weight} ${units}`;
    return `${sets[0].weight} → ${target.weight} ${units} · ${sets.map((x) => x.reps).join("-")}`;
  };

  return (
    <div>
      {/* ---------------------------------------------------------- Bikini Pro session */}
      {session && (
        <section className={`${styles.card} ${styles.squatCard}`}>
          <div className={styles.sectionHead}>
            <span className={styles.sectionTitle}>{session.title}</span>
            <button className={styles.linkBtn} onClick={() => setPickingDay(true)}>
              Switch day
            </button>
          </div>
          <div className={styles.exMeta}>
            {session.weekday !== usualWeekday(todayWd) ? `${DAY_NAMES[session.weekday]}'s session · ` : ""}
            {learned && !usePlan
              ? `Your usual, from ${DAY_NAMES[fromKey(learned.from).getDay()].slice(0, 3)} ${learned.from.slice(5).replace("-", "/")}`
              : "Bikini Pro plan"}
            {session.deload ? " · deload" : ""}
            {learned && (
              <>
                {" · "}
                <button className={styles.linkBtn} style={{ padding: 0 }} onClick={() => setUsePlan(!usePlan)}>
                  {usePlan ? "Use my usual" : "Use the plan"}
                </button>
              </>
            )}
          </div>
          {catchUp && (
            <p className={styles.notice}>
              You trained {catchUp.done} {catchUp.doneOn === shiftDate(dateKey, -1) ? "yesterday" : "two days ago"}, so today is{" "}
              {catchUp.title} (not done yet this week).{" "}
              <button
                className={styles.linkBtn}
                style={{ padding: 0 }}
                onClick={() =>
                  edit((dd) => {
                    dd.planDay = usualWeekday(todayWd);
                    dd.title = bikiniDay(dateKey).title;
                  })
                }
              >
                Do {catchUp.done} anyway
              </button>
            </p>
          )}
          {stageNotes(dateKey).map((n) => (
            <p key={n} className={styles.notice}>
              {n}
            </p>
          ))}
          {session.rest ? (
            <p style={{ marginTop: 6 }}>
              Rest and recover: an easy walk, stretching and good sleep. Recovery is when the muscle gets built.
            </p>
          ) : (
            <>
              <ul className={styles.list}>
                {sessionAll.map((e) =>
                  e.inWorkout ? (
                    <ExRow
                      key={e.planned}
                      exId={e.exId}
                      meta={`✓ In today's workout${(() => {
                        const from = day.exercises.find((x) => x.exId === e.exId)?.carriedFrom;
                        return from ? ` · moved from ${DAY_NAMES[fromKey(from).getDay()]}` : "";
                      })()}`}
                    />
                  ) : (
                    <ExRow
                      key={e.planned}
                      exId={e.exId}
                      meta={`${e.sets} × ${e.reps}${e.build ? ` · ${e.build}` : ""}${e.note ? ` · ${e.note}` : ""}${fitsFor(e) ? "" : " · doesn't fit"}`}
                      checked={!isOff(e) && fitsFor(e)}
                      onCheck={(v) => setSessionOff((m) => ({ ...m, [e.planned]: !v }))}
                      onSwitch={() =>
                        setSwitching({
                          exId: e.exId,
                          region: musclesFor(e.exId).primary[0],
                          exclude: [...inWorkout, ...sessionRows.map((x) => x.exId)],
                          onPick: (id) => {
                            setSessionSwap((m) => ({ ...m, [e.planned]: id }));
                            setSessionOff((m) => ({ ...m, [e.planned]: false }));
                          },
                        })
                      }
                    />
                  ),
                )}
              </ul>
              {!sessionRows.length && <p style={{ marginTop: 6 }}>All of this session is in today&apos;s workout.</p>}
              {gaps.length > 0 && (
                <>
                  <div className={styles.sectionHead} style={{ marginTop: 12 }}>
                    <span className={styles.sectionTitle}>Missing angles</span>
                    <span className={styles.exMeta}>tick to add</span>
                  </div>
                  <ul className={styles.list}>
                    {gaps.map((g) => (
                      <ExRow
                        key={g.key}
                        exId={g.exId}
                        meta={`${REGIONS[g.region]} · ${g.angle.label} · ${gapSets} × ${g.angle.reps}`}
                        checked={Boolean(gapOn[g.key])}
                        onCheck={(v) => setGapOn((m) => ({ ...m, [g.key]: v }))}
                        onSwitch={() =>
                          setSwitching({
                            exId: g.exId,
                            region: g.region,
                            preferred: { label: g.angle.label, ids: g.angle.options },
                            exclude: [...inWorkout, ...sessionRows.map((x) => x.exId)],
                            onPick: (id) => {
                              setGapSwap((m) => ({ ...m, [g.key]: id }));
                              setGapOn((m) => ({ ...m, [g.key]: true }));
                            },
                          })
                        }
                      />
                    ))}
                  </ul>
                </>
              )}
              {session.lower && state.settings.lowerNote && (
                <p className={styles.exMeta} style={{ marginTop: 8 }}>
                  {state.settings.lowerNote}
                </p>
              )}
            </>
          )}
        </section>
      )}

      {/* ---------------------------------------------------------- Main lifts */}
      <section className={`${styles.card} ${bikini ? "" : styles.squatCard}`}>
        <div className={styles.sectionHead}>
          <span className={styles.sectionTitle}>{bikini ? "Squat & deadlift pyramids" : "Main lifts"}</span>
          {bikini && <span className={styles.exMeta}>optional</span>}
          {!progressive && !bikini && (
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={lightNow}
                onChange={(e) =>
                  edit((d) => {
                    for (const l of LIFTS) {
                      d[l.key].light = e.target.checked;
                      d[l.key].sets = d[l.key].sets.filter((x) => x.done); // planned numbers change with the day type
                    }
                  })
                }
              />
              Light day
            </label>
          )}
        </div>
        <ul className={styles.list}>
          {LIFTS.map((lift) => {
            const skipped = liftSkipped(state, day, lift, dateKey);
            const next = progressive && skipped && day[lift.key].skip == null ? nextLiftDay(state, lift, dateKey) : null;
            const canSkip = progressive || bikini || lift.key === "deadlift";
            return (
              <li key={lift.key} className={styles.exRow}>
                <div className={styles.grow} style={{ opacity: skipped ? 0.5 : 1 }}>
                  <div className={styles.exName}>{lift.name}</div>
                  <div className={styles.exMeta}>
                    {skipped
                      ? next
                        ? `Rest day · next ${next}`
                        : bikini && day[lift.key].skip == null
                          ? liftSummary(lift)
                          : "Skipped today"
                      : liftSummary(lift)}
                  </div>
                </div>
                {canSkip && (
                  <button className={styles.linkBtn} onClick={() => edit((d) => (d[lift.key].skip = !skipped))}>
                    {skipped ? "Add" : "Skip"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------------------------------------------------------- Muscles + search */}
      <section className={styles.card}>
        <div className={styles.sectionHead}>
          <span className={styles.sectionTitle}>Add muscles</span>
          {regions.length === 0 && planned?.items?.length > 0 && (
            <button className={styles.linkBtn} onClick={onUseRoutine}>
              Saved routine
            </button>
          )}
        </div>
        <div style={{ marginTop: 6 }}>
          <MuscleMap primary={regions} size="md" onRegion={toggleRegion} />
        </div>
        {regions.length > 0 && (
          <div className={styles.chipScroll}>
            {regions.map((r) => (
              <button key={r} className={`${styles.chip} ${styles.chipOn}`} onClick={() => toggleRegion(r)}>
                {REGIONS[r]} ✕
              </button>
            ))}
          </div>
        )}
        <input
          type="search"
          className={styles.input}
          style={{ width: "100%", marginTop: 10, boxSizing: "border-box" }}
          placeholder="🔍  Search exercises"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search exercises by name"
        />
        {query.trim() && (
          <ul className={styles.list} style={{ marginTop: 4 }}>
            {found.slice(0, 15).map((e) => (
              <ExRow key={e.id} exId={e.id} meta={e.muscles} checked={extra.includes(e.id)} onCheck={(v) => toggleExtra(e.id, v)} />
            ))}
            {!found.some((e) => e.name.toLowerCase() === query.trim().toLowerCase()) && (
              <li className={styles.exRow}>
                <button
                  className={styles.linkBtn}
                  onClick={() => {
                    toggleExtra(addCustom(query), true);
                    setQuery("");
                  }}
                >
                  + Add “{query.trim()}” as your own exercise
                </button>
              </li>
            )}
          </ul>
        )}
        {fromSearch.length > 0 && (
          <div className={styles.chipScroll}>
            {fromSearch.map((id) => (
              <button key={id} className={`${styles.chip} ${styles.chipOn}`} onClick={() => toggleExtra(id, false)}>
                {EXERCISE_BY_ID[id]?.name} ✕
              </button>
            ))}
          </div>
        )}
      </section>

      {/* ---------------------------------------------------------- Suggestions */}
      {!built &&
        regions.map((region) => {
          const others = othersFor(region);
          return (
            <section key={region} className={styles.card}>
              <div className={styles.sectionHead}>
                <span className={styles.sectionTitle}>{REGIONS[region]}</span>
                {others.length > 0 && (
                  <button className={styles.linkBtn} onClick={() => setShowAll((m) => ({ ...m, [region]: !m[region] }))}>
                    {showAll[region] ? "Show less" : `All ${others.length + rows.filter((r) => r.region === region).length}`}
                  </button>
                )}
              </div>
              <ul className={styles.list}>
                {rows
                  .filter((r) => r.region === region)
                  .map((r) => (
                    <ExRow
                      key={r.key}
                      exId={pick(r)}
                      meta={pick(r) ? `3 × ${r.angle.reps}` : "No exercise left for this angle"}
                      checked={isOn(r)}
                      onCheck={pick(r) ? (v) => setOn((o) => ({ ...o, [r.key]: v })) : undefined}
                      onSwitch={
                        pick(r)
                          ? () =>
                              setSwitching({
                                exId: pick(r),
                                region: r.region,
                                preferred: { label: r.angle.label, ids: r.angle.options },
                                exclude: [...inWorkout, ...rows.filter((x) => x.key !== r.key).map(pick)].filter(Boolean),
                                onPick: (id) => {
                                  setChoice((c) => ({ ...c, [r.key]: id }));
                                  setOn((o) => ({ ...o, [r.key]: true }));
                                },
                              })
                          : undefined
                      }
                    />
                  ))}
                {showAll[region] &&
                  others.map((e) => (
                    <ExRow key={e.id} exId={e.id} meta={e.muscles} checked={extra.includes(e.id)} onCheck={(v) => toggleExtra(e.id, v)} />
                  ))}
              </ul>
            </section>
          );
        })}

      {/* ---------------------------------------------------------- Build for time */}
      <section className={styles.card}>
        <span className={styles.sectionTitle}>Short on time?</span>
        <div className={styles.chipScroll}>
          {[20, 30, 45, 60, 75, 90].map((m) => {
            const on = (trimSession ? fit : minutes) === m;
            return (
              <button
                key={m}
                className={`${styles.chip} ${on ? styles.chipOn : ""}`}
                onClick={() => (trimSession ? setFit(on ? null : m) : setMinutes(on ? null : m))}
                aria-pressed={on}
              >
                {m} min
              </button>
            );
          })}
        </div>
        {trimSession && (
          <div className={styles.exMeta} style={{ marginTop: 6 }}>
            {fit
              ? `Keeps the first ${sessionFits.filter(Boolean).length} of ${sessionRows.length} exercises (~${sessionTimes.filter((t) => t <= fit).at(-1) ?? 0} min).`
              : `Today's session takes about ${fitTime} min. Pick a time to keep the first exercises that fit.`}
          </div>
        )}

        {built && (
          <>
            <ul className={styles.list} style={{ marginTop: 6 }}>
              {built.lifts.map((l) => (
                <li key={l.key} className={styles.exRow}>
                  <div className={styles.grow}>
                    <div className={styles.exName}>{l.name}</div>
                    <div className={styles.exMeta}>~{l.minutes} min</div>
                  </div>
                </li>
              ))}
              {builtItems.map((it) => (
                <ExRow
                  key={it.suggested}
                  exId={it.exId}
                  meta={`${REGIONS[it.region]} · ${it.sets} × ${it.reps} · ~${it.minutes} min`}
                  onSwitch={() =>
                    setSwitching({
                      exId: it.exId,
                      region: it.region,
                      preferred: { label: it.angle, ids: it.options },
                      exclude: builtItems.map((x) => x.exId),
                      onPick: (id) => setBuiltSwap((m) => ({ ...m, [it.suggested]: id })),
                    })
                  }
                />
              ))}
            </ul>
            <div className={styles.exMeta} style={{ marginTop: 6 }}>
              ~{built.total} of {minutes} min{built.notes.length ? ` · ${built.notes.join(" ")}` : ""}
            </div>
          </>
        )}
      </section>

      {day.exercises.length > 0 && (
        <p style={{ margin: "4px 2px 10px" }}>
          In today&apos;s workout: {day.exercises.map((e) => EXERCISE_BY_ID[e.exId]?.name).join(", ")}
        </p>
      )}

      {pickingDay && session && (
        <div className={styles.backdrop} onClick={() => setPickingDay(false)} role="presentation">
          <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Switch day">
            <div className={styles.sectionHead}>
              <div className={styles.grow}>
                <div className={styles.sectionTitle}>Do another day&apos;s session</div>
                <div className={styles.exMeta}>Equipment busy? Swap in a day that uses what&apos;s free.</div>
              </div>
              <button className={`${styles.btn} ${styles.btnSmall}`} onClick={() => setPickingDay(false)}>
                Close
              </button>
            </div>
            <label className={styles.toggle} style={{ marginTop: 10 }}>
              <input type="checkbox" checked={makeUsual} onChange={(e) => setMakeUsual(e.target.checked)} />
              Make it my usual for {DAY_NAMES[todayWd]}s (swaps the two days every week)
            </label>
            {Object.keys(state.settings.dayMap ?? {}).length > 0 && (
              <button className={styles.linkBtn} onClick={() => setSettings({ dayMap: {} })}>
                Go back to the plan&apos;s day order
              </button>
            )}
            <ul className={styles.list} style={{ marginTop: 8 }}>
              {weekSessions(dateKey)
                .filter((d) => !d.rest)
                .map((d) => {
                  const own = d.weekday === usualWeekday(todayWd);
                  const current = d.weekday === session.weekday;
                  return (
                    <li key={d.weekday} className={styles.exRow}>
                      <div className={styles.grow}>
                        <div className={styles.exName} style={current ? { color: "var(--accent)" } : undefined}>
                          {d.title}
                          <span className={styles.exMeta}>
                            {" "}
                            · {DAY_NAMES[d.weekday]}
                            {own ? ` (your usual ${DAY_NAMES[todayWd]})` : ""}
                          </span>
                        </div>
                        <div className={styles.exMeta}>
                          {(learnedSession(d, state.logs, dateKey)?.ex ?? d.ex).map((e) => EXERCISE_BY_ID[e.exId]?.name).join(" · ")}
                        </div>
                      </div>
                      <button
                        className={`${styles.btn} ${styles.btnSmall} ${current ? "" : styles.btnPrimary}`}
                        disabled={current && !(makeUsual && !own)}
                        onClick={() => {
                          if (makeUsual && !own) {
                            // Swap: today's weekday takes this session, and the weekday that had it
                            // takes today's old one. Entries that point at themselves are dropped.
                            const map = { ...(state.settings.dayMap ?? {}) };
                            const other = [0, 1, 2, 3, 4, 5, 6].find((wd) => usualWeekday(wd) === d.weekday);
                            const mine = usualWeekday(todayWd);
                            map[todayWd] = d.weekday;
                            if (other != null && other !== todayWd) map[other] = mine;
                            for (const k of Object.keys(map)) if (Number(k) === map[k]) delete map[k];
                            setSettings({ dayMap: map });
                          }
                          edit((dd) => {
                            dd.planDay = own || makeUsual ? null : d.weekday;
                            dd.title = d.title;
                          });
                          setMakeUsual(false);
                          setSessionOff({});
                          setSessionSwap({});
                          setGapOn({});
                          setGapSwap({});
                          setUsePlan(false);
                          setFit(null);
                          setPickingDay(false);
                        }}
                      >
                        {current ? "Now" : "Do this"}
                      </button>
                    </li>
                  );
                })}
            </ul>
          </div>
        </div>
      )}

      {switching && (
        <SwapSheet
          exId={switching.exId}
          region={switching.region}
          preferred={switching.preferred}
          exclude={switching.exclude}
          onClose={() => setSwitching(null)}
          onPick={(id) => {
            switching.onPick(id);
            setSwitching(null);
          }}
        />
      )}

      <div className={styles.stickyCta}>
        {built ? (
          <button className={`${styles.btn} ${styles.btnPrimary} ${styles.btnBlock}`} onClick={useBuilt}>
            Start {minutes}-min workout{extraChosen.length ? ` + ${extraChosen.length}` : ""}
          </button>
        ) : (
          <button className={`${styles.btn} ${styles.btnPrimary} ${styles.btnBlock}`} onClick={add}>
            {total > 0
              ? day.exercises.length
                ? `Add ${total} to workout`
                : `Start · ${total} exercise${total > 1 ? "s" : ""}`
              : day.exercises.length || !LIFTS.some((l) => !liftSkipped(state, day, l, dateKey))
                ? "Go to workout"
                : "Start with main lifts"}
          </button>
        )}
      </div>
    </div>
  );
}
