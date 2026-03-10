import React, { useMemo, useState } from "react";
import "./ProgrammerCalendar.css";

const WORK_DAY_HOURS = 8;
const daysOfWeek = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];

function europeNow() {
  const n = new Date();
  const s = n.toLocaleString("en-US", { timeZone: "Europe/Bucharest" });
  return new Date(s);
}

function fmtYMD_EU(date) {
  return date.toLocaleDateString("en-CA", { timeZone: "Europe/Bucharest" });
}

function parseYMD(s) {
  if (!s) return null;
  const [y,m,d] = s.split("-").map(Number);
  return new Date(y, m-1, d, 0, 0, 0, 0);
}

function formatHours(h) {
  return h % 1 === 0 ? `${h}h` : `${h.toFixed(1)}h`;
}

export default function ProgrammersCalendar({ tasks = [], year, month, role = "dev" }) {
  const [currentMonth, setCurrentMonth] = useState(month);
  const [currentYear, setCurrentYear] = useState(year);

  const monthDays = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const arr = [];
    let startWeekDay = firstDay.getDay();
    startWeekDay = startWeekDay === 0 ? 6 : startWeekDay - 1;
    for (let i = 0; i < startWeekDay; i++) arr.push(null);
    for (let d = 1; d <= lastDay.getDate(); d++) arr.push(new Date(currentYear, currentMonth, d));
    return arr;
  }, [currentMonth, currentYear]);

  const daySlots = useMemo(() => {
    const slots = {};
    monthDays.forEach(d => { if(d) slots[fmtYMD_EU(d)] = []; });
    const alloc = {};
    const todayKey = fmtYMD_EU(europeNow());
    let todayUsed = false;
    const sorted = [...tasks].sort((a,b) => {
      const startA = role === "dev" ? a.startDateDev : a.startDateQA;
      const startB = role === "dev" ? b.startDateDev : b.startDateQA;
      if (startA === startB) return new Date(a.createdAt) - new Date(b.createdAt);
      return startA < startB ? -1 : 1;
    });

    sorted.forEach(task => {
      let remaining = role === "dev" ? Number(task.devHours) || 0 : Number(task.qaHours) || 0;
      if (remaining <= 0) return;
      let cur = parseYMD(role === "dev" ? task.startDateDev || todayKey : task.startDateQA || todayKey);
      if (fmtYMD_EU(cur) < todayKey) cur = parseYMD(todayKey);
      while (remaining > 0) {
        const dayOfWeek = cur.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) { cur.setDate(cur.getDate() + 1); continue; }
        const key = fmtYMD_EU(cur);
        const already = alloc[key] || 0;
        let canTake = Math.max(0, WORK_DAY_HOURS - already);
        if (key === todayKey) {
          if (todayUsed) canTake = 0;
          else {
            const now = europeNow();
            const remainingMinutes = Math.max(0, 17*60 - (now.getHours()*60 + now.getMinutes()));
            canTake = Math.ceil(Math.min(canTake, remainingMinutes/60));
            if (canTake > 0) todayUsed = true;
          }
        }
        const take = Math.min(canTake, remaining);
        if (take > 0) {
          alloc[key] = (alloc[key] || 0) + take;
          if(slots[key]) slots[key].push({ taskId: task.id, title: task.title, color: task.color, hours: take });
          remaining -= take;
        }
        cur.setDate(cur.getDate() + 1);
      }
    });

    return slots;
  }, [tasks, monthDays, role]);

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(y => y - 1);
    } else setCurrentMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(y => y + 1);
    } else setCurrentMonth(m => m + 1);
  };

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <button onClick={prevMonth}>{"<"}</button>
        <div className="calendar-title">{currentYear} - {String(currentMonth+1).padStart(2,"0")}</div>
        <button onClick={nextMonth}>{">"}</button>
      </div>

      <div className="calendar-grid">
        {daysOfWeek.map(d => <div key={d} className="day-of-week">{d}</div>)}

        {monthDays.map((day, idx) => {
          if (!day) return <div key={idx} className="day-cell empty"></div>;
          const key = fmtYMD_EU(day);
          const items = daySlots[key] || [];
          const total = items.reduce((s,i)=> s + i.hours, 0);
          return (
            <div key={key} className="day-cell">
              <div className="date-label">{day.getDate()}</div>
              <div className="day-bar">
                {items.map((slot, idx2) => {
                  const pct = (slot.hours / WORK_DAY_HOURS) * 100;
                  return (
                    <div key={idx2} className="task-slot"
                      style={{ width: `${pct}%`, backgroundColor: slot.color }}
                      title={`${slot.title} — ${slot.hours}h`}>
                      {formatHours(slot.hours)}
                    </div>
                  );
                })}
              </div>
              {total >= WORK_DAY_HOURS && <div className="full-day-overlay">Full</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
