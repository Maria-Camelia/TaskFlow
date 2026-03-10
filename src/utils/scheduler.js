// src/utils/scheduler.js
export function addDays(dateStr, n) {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export function buildSchedule(tasks, programmers, daysToLookAhead = 90) {
  // returns array of slots: { taskId, programmerId, date: "YYYY-MM-DD", hours, color, title }
  const today = new Date().toISOString().slice(0, 10);

  // init capacity map: each programmer has days with 8 available hours
  const capacity = {};
  programmers.forEach((p) => {
    capacity[p] = {};
    for (let i = 0; i < daysToLookAhead; i++) {
      const d = addDays(today, i);
      capacity[p][d] = 8;
    }
  });

  // sort tasks: priority first then createdAt (older first)
  const sorted = [...tasks].sort((a, b) => {
    if ((a.isPriority === b.isPriority)) {
      return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
    }
    return a.isPriority ? -1 : 1;
  });

  const slots = [];

  for (const t of sorted) {
    if (!t.assignedTo || t.isDone) continue; // schedule only assigned & not done

    let remaining = Number(t.estimatedHours) || 0;
    if (remaining <= 0) continue;

    let cur = t.startDate || today;
    let safety = 0;
    while (remaining > 0 && safety < daysToLookAhead * 3) {
      // ensure capacity entry exists for the day (extend if necessary)
      if (!capacity[t.assignedTo] || capacity[t.assignedTo][cur] === undefined) {
        // extend capacity map up to the needed day
        const existingDays = Object.keys(capacity[t.assignedTo] || {}).length;
        for (let k = 0; k <= daysToLookAhead; k++) {
          const d = addDays(today, existingDays + k);
          if (capacity[t.assignedTo][d] === undefined) capacity[t.assignedTo][d] = 8;
        }
      }

      const avail = capacity[t.assignedTo][cur] || 0;
      if (avail > 0) {
        const take = Math.min(avail, remaining);
        slots.push({
          taskId: t.id,
          programmerId: t.assignedTo,
          date: cur,
          hours: take,
          color: t.color,
          title: t.title,
        });
        capacity[t.assignedTo][cur] -= take;
        remaining -= take;
      }

      cur = addDays(cur, 1);
      safety++;
    }

    if (remaining > 0) {
      // overflow: put remaining on last day after lookahead
      const overflowDay = addDays(today, daysToLookAhead + 1);
      slots.push({
        taskId: t.id,
        programmerId: t.assignedTo,
        date: overflowDay,
        hours: remaining,
        color: t.color,
        title: t.title,
      });
    }
  }

  return slots;
}
