// src/components/TaskList.jsx
import React, { useEffect, useState } from "react";
import TaskItem from "./TaskItem";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import "./TaskList.css";
import ProgrammersCalendar from "./ProgrammersCalendar.jsx";
import { loadBackup, saveBackup } from "../utils/idb.js";


const WORK_DAY_HOURS = 8;

function europeNow() {
  const n = new Date();
  const str = n.toLocaleString("en-US", { timeZone: "Europe/Bucharest" });
  return new Date(str);
}

function fmtYMD_EU(date) {
  return date.toLocaleDateString("en-CA", { timeZone: "Europe/Bucharest" });
}

export default function TaskList() {
  const [tasks, setTasks] = useLocalStorage("tasks", []);
  const [title, setTitle] = useState("");
  const [devHours, setDevHours] = useState("");
  const [qaHours, setQaHours] = useState("");
  const [priorityLevel, setPriorityLevel] = useState("low");
  const [color, setColor] = useState("#00ff00");
  const [devAssignedTo, setDevAssignedTo] = useState("");
  const [qaAssignedTo, setQaAssignedTo] = useState("");
  const [startDateDev, setStartDateDev] = useState("");
  const [startDateQA, setStartDateQA] = useState("");

  const devs = { p1: "John", p2: "Albert", p3: "Simon" };
  const qa = { q1: "Anna" };

  const totalDev = tasks.filter(t => !t.isDoneDev).reduce((s, t) => s + (Number(t.devHours) || 0), 0);
  const totalQA = tasks.filter(t => !t.isDoneQA).reduce((s, t) => s + (Number(t.qaHours) || 0), 0);

  const priorityColorMap = {
    high: "#ff0000",
    medium: "#ffff00",
    low: "#00ff00"
  };

  const sortTasks = (taskArray) => {
    return [...taskArray].sort((a,b) => {
      const aDone = a.isDoneDev && a.isDoneQA;
      const bDone = b.isDoneDev && b.isDoneQA;
      if (aDone && !bDone) return 1;
      if (!aDone && bDone) return -1;
      if (a.isPriority && !b.isPriority) return -1;
      if (!a.isPriority && b.isPriority) return 1;
      return new Date(a.createdAt) - new Date(b.createdAt);
    });
  };

  useEffect(() => {
    (async () => {
      try {
        const lsRaw = window.localStorage.getItem("tasks");
        if (!lsRaw || lsRaw === "" || lsRaw === "[]") {
          const b = await loadBackup();
          if (b && Array.isArray(b.tasks) && b.tasks.length > 0) {
            setTasks(sortTasks(b.tasks));
            console.info("Restored tasks from IndexedDB at startup.");
          }
        }
      } catch (err) {
        console.warn("Bootstrap restore failed:", err);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await saveBackup(tasks);
      } catch (err) {
        console.warn("Failed to save backup to IndexedDB:", err);
      }
    })();
  }, [tasks]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return alert("Titlu required");
    if ((!devHours || devHours <= 0) && (!qaHours || qaHours <= 0)) return alert("Adaugă ore pentru Dev sau QA");

    const taskColor = priorityColorMap[priorityLevel];
    const isHighPriority = priorityLevel === "high";

    const newTask = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random(),
      title: title.trim(),
      devHours: Number(devHours) || 0,
      qaHours: Number(qaHours) || 0,
      color: taskColor,
      isDoneDev: false,
      isDoneQA: false,
      isPriority: isHighPriority,
      devAssignedTo: devAssignedTo || null,
      qaAssignedTo: qaAssignedTo || null,
      startDateDev: startDateDev || null,
      startDateQA: startDateQA || null,
      createdAt: new Date().toISOString()
    };

    const updatedTasks = sortTasks([newTask, ...tasks]);
    setTasks(updatedTasks);

    setTitle(""); setDevHours(""); setQaHours("");
    setPriorityLevel("low"); setDevAssignedTo(""); setQaAssignedTo("");
    setStartDateDev(""); setStartDateQA("");
  };

  const updateTask = (updatedTask) => {
    const updatedTasks = tasks.map(t => t.id === updatedTask.id ? updatedTask : t);
    setTasks(sortTasks(updatedTasks));
  };

  const exportTasks = (format = "json") => {
    if (!tasks || tasks.length === 0) return alert("Nu există taskuri de exportat!");
    if (format === "json") {
      const dataStr = JSON.stringify(tasks, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `tasks_backup_${new Date().toISOString().slice(0,10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } else {
      const dataStr = tasks.map(t => `Title: ${t.title}\nDev: ${t.devHours}h\nQA: ${t.qaHours}h\n---`).join("\n\n");
      const blob = new Blob([dataStr], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `tasks_backup_${new Date().toISOString().slice(0,10)}.txt`;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  const importTasks = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const importedTasks = JSON.parse(evt.target.result);
        if (Array.isArray(importedTasks)) {
          setTasks(sortTasks(importedTasks));
          alert("Tasks imported successfully!");
        } else {
          alert("Fișier invalid");
        }
      } catch (err) {
        alert("Eroare la citirea fișierului");
        console.error(err);
      }
    };
    reader.readAsText(file);
  };

  const handleManualRestoreBackup = async () => {
    try {
      const b = await loadBackup();
      if (b && Array.isArray(b.tasks) && b.tasks.length > 0) {
        setTasks(sortTasks(b.tasks));
        alert("Restore reușit din IndexedDB.");
      } else {
        alert("Nu există backup în IndexedDB.");
      }
    } catch (err) {
      console.error(err);
      alert("Eroare la restaurare.");
    }
  };

  return (
    <div className="task-page-container">
      {/* Lista de taskuri */}
      <div className="task-list-container">
        <h2>Total Dev: {totalDev}h — Total QA: {totalQA}h</h2>

        <form className="task-form" onSubmit={handleSubmit}>
          <input type="text" placeholder="Titlu task" value={title} onChange={e => setTitle(e.target.value)} />
          <input type="number" step="0.1" placeholder="Dev Hours" value={devHours} onChange={e => setDevHours(e.target.value)} />
          <select value={devAssignedTo} onChange={e => setDevAssignedTo(e.target.value)}>
            <option value="">Dev: Nimeni</option>
            {Object.entries(devs).map(([k,n]) => <option key={k} value={k}>{n}</option>)}
          </select>
          <input type="date" value={startDateDev} onChange={e => setStartDateDev(e.target.value)} />

          <input type="number" step="0.1" placeholder="QA Hours" value={qaHours} onChange={e => setQaHours(e.target.value)} />
          <select value={qaAssignedTo} onChange={e => setQaAssignedTo(e.target.value)}>
            <option value="">QA: Nimeni</option>
            {Object.entries(qa).map(([k,n]) => <option key={k} value={k}>{n}</option>)}
          </select>
          <input type="date" value={startDateQA} onChange={e => setStartDateQA(e.target.value)} />

          <select value={priorityLevel} onChange={e => setPriorityLevel(e.target.value)}>
            <option value="high" style={{ color: "#ff0000" }}>High</option>
            <option value="medium" style={{ color: "#ffff00" }}>Medium</option>
            <option value="low" style={{ color: "#00ff00" }}>Low</option>
          </select>

          <button type="submit">Adaugă</button>
        </form>

        <div className="task-export-import" style={{ margin: "10px 0" }}>
          <button type="button" onClick={() => exportTasks("json")}>Export JSON</button>
          <button type="button" onClick={() => exportTasks("txt")} style={{ marginLeft: 8 }}>Export TXT</button>
          <label style={{ marginLeft: 12 }}>
            Choose File
            <input type="file" accept=".json" onChange={importTasks} />
          </label>
          <button type="button" onClick={handleManualRestoreBackup} style={{ marginLeft: 8 }}>Restore Backup (IDB)</button>
        </div>

        <ul className="task-list">
          {tasks.map(t => (
            <TaskItem
              key={t.id}
              task={t}
              tasks={tasks}
              setTasks={setTasks}
              programmers={{...devs, ...qa}}
              onUpdateTask={updateTask}
            />
          ))}
        </ul>
      </div>

      {/* Calendarele separate */}
      <div className="calendars-wrapper">
        <div className="calendars-container">
          {Object.entries(devs).map(([k,name]) => (
            <div key={k} className="calendar-wrapper">
              <h3>{name} (Dev)</h3>
              <ProgrammersCalendar
                tasks={tasks.filter(t => t.devAssignedTo === k)}
                role="dev"
                month={new Date().getMonth()}
                year={new Date().getFullYear()}
              />
            </div>
          ))}
          {Object.entries(qa).map(([k,name]) => (
            <div key={k} className="calendar-wrapper">
              <h3>{name} (QA)</h3>
              <ProgrammersCalendar
                tasks={tasks.filter(t => t.qaAssignedTo === k)}
                role="qa"
                month={new Date().getMonth()}
                year={new Date().getFullYear()}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
