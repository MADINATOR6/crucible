export function sessionProgress(day, ref, isDone) {
  let done = 0, total = 0;
  day.entries.forEach((entry, entryIndex) => entry.sets.forEach((set, setIndex) => {
    total++;
    if (isDone({ ...ref, entryIndex, setIndex })) done++;
  }));
  return { done, total };
}

// The next session to train. The anchor is the last day in the programme with any work done; its week is the
// current one. A skipped day is passed over, but never moves the anchor. In order:
//  1. The day in progress: the one the newest set was logged for, or else the anchor itself, while it is partly done.
//  2. The days of the current week that were never started. Training the week out of order postpones a day, it
//     does not drop it.
//  3. A day of the current week that was cut short, so its sets are offered once more before the week is left.
//  4. The first open day after the anchor.
// Gaps in older weeks and blocks are history, not the next session. `isSkipped(dayRef)` and `lastLogged` (the day
// the newest set was logged for) are optional.
export function nextSession(programme, isDone, isSkipped = () => false, lastLogged = null) {
  const ordered = (items) => [...items].sort((a, b) => a.number - b.number);
  const days = [];
  let last = null; // the programme's final day, even an empty one: the answer when everything is done
  for (const block of ordered(programme?.blocks || [])) {
    for (const week of ordered(block.weeks)) {
      for (const day of ordered(week.days)) {
        last = { blockNumber: block.number, weekNumber: week.number, dayNumber: day.number };
        const { done, total } = sessionProgress(day, last, isDone);
        if (total) days.push({ ref: last, done, open: done < total && !isSkipped(last) });
      }
    }
  }
  const anchorAt = days.findLastIndex((d) => d.done > 0);
  const anchor = days[anchorAt];
  const week = days.filter((d) => d.open && d.ref.blockNumber === anchor?.ref.blockNumber && d.ref.weekNumber === anchor.ref.weekNumber);
  const isLastLogged = ({ ref }) => ['blockNumber', 'weekNumber', 'dayNumber'].every((k) => ref[k] === lastLogged?.[k]);
  const next = week.find((d) => d.done > 0 && isLastLogged(d)) ?? week.find((d) => d === anchor)
    ?? week.find((d) => !d.done) ?? week[0] ?? days.slice(Math.max(0, anchorAt)).find((d) => d.open);
  return next?.ref ?? last;
}

export function plannedValues(set) {
  const weight = set.load || (set.loadRange ? { value: set.loadRange.min, unit: set.loadRange.unit } : null);
  if (!weight || typeof set.repsMin !== 'number') return null;
  return { weight, reps: set.repsMin, rpe: set.targetRpe ?? null };
}
