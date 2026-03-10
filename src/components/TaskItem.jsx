import React, { useState } from "react";
import "./TaskList.css";

const priorityColorMap = {
  high: "#ff0000",
  medium: "#ffff00",
  low: "#00ff00"
};

const TaskItem = ({ task, tasks, setTasks, programmers, onUpdateTask }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDevHours, setEditDevHours] = useState(task.devHours);
  const [editQaHours, setEditQaHours] = useState(task.qaHours);
  const [editDevAssigned, setEditDevAssigned] = useState(task.devAssignedTo || "");
  const [editQaAssigned, setEditQaAssigned] = useState(task.qaAssignedTo || "");
  const [editStartDateDev, setEditStartDateDev] = useState(task.startDateDev || "");
  const [editStartDateQA, setEditStartDateQA] = useState(task.startDateQA || "");

  // determinăm nivelul curent al priority pentru dropdown
  const initialPriorityLevel = task.isPriority ? "high" :
    task.color === "#ffff00" ? "medium" : "low";
  const [editPriorityLevel, setEditPriorityLevel] = useState(initialPriorityLevel);

  const saveEdit = (e) => {
    e.preventDefault();
    if (!editTitle || (editDevHours <= 0 && editQaHours <= 0)) return;

    const updated = {
      ...task,
      title: editTitle,
      devHours: Number(editDevHours) || 0,
      qaHours: Number(editQaHours) || 0,
      devAssignedTo: editDevAssigned || null,
      qaAssignedTo: editQaAssigned || null,
      startDateDev: editStartDateDev || null,
      startDateQA: editStartDateQA || null,
      color: priorityColorMap[editPriorityLevel],
      isPriority: editPriorityLevel === "high"
    };

    if (typeof onUpdateTask === "function") {
      onUpdateTask(updated);
    } else {
      setTasks(tasks.map((t) => (t.id === task.id ? updated : t)));
    }

    setIsEditing(false);
  };

  const toggleDoneDev = () => {
    const updatedTask = { ...task, isDoneDev: !task.isDoneDev };
    if (typeof onUpdateTask === "function") {
      onUpdateTask(updatedTask);
    } else {
      setTasks(prev => prev.map(t => t.id === task.id ? updatedTask : t));
    }
  };

  const toggleDoneQA = () => {
    const updatedTask = { ...task, isDoneQA: !task.isDoneQA };
    if (typeof onUpdateTask === "function") {
      onUpdateTask(updatedTask);
    } else {
      setTasks(prev => prev.map(t => t.id === task.id ? updatedTask : t));
    }
  };

  const deleteTask = () => {
    if (window.confirm("Sigur ștergi acest task?")) {
      setTasks(tasks.filter((t) => t.id !== task.id));
    }
  };

  return (
    <li
      className="task-item"
      style={{ borderLeftColor: task.color, opacity: (task.isDoneDev && task.isDoneQA) ? 0.6 : 1 }}
    >
      {!isEditing ? (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div className={`task-title ${(task.isDoneDev && task.isDoneQA) ? "done" : ""}`}>
              {task.isPriority && "⭐ "} {task.title}
            </div>

            <div style={{ fontSize: 13, color: "#ddd" }}>
              {task.devHours > 0 && (
                <span>
                  {task.devHours}h • {task.devAssignedTo ? programmers[task.devAssignedTo] : "Nimeni"} • {task.startDateDev || "-"} • {task.isDoneDev ? "(done)" : ""}
                </span>
              )}
              {task.qaHours > 0 && (
                <span>
                  {task.devHours > 0 && " | "}
                  {task.qaHours}h • {task.qaAssignedTo ? programmers[task.qaAssignedTo] : "Nimeni"} • {task.startDateQA || "-"} • {task.isDoneQA ? "(done)" : ""}
                </span>
              )}
            </div>
          </div>

          <div className="task-buttons">
            {task.devHours > 0 && <button className="done-btn" onClick={toggleDoneDev}>{task.isDoneDev ? "Undone Dev" : "Done Dev"}</button>}
            {task.qaHours > 0 && <button className="done-btn" onClick={toggleDoneQA}>{task.isDoneQA ? "Undone QA" : "Done QA"}</button>}
            <button className="edit-btn" onClick={() => setIsEditing(true)}>Edit</button>
            <button className="delete-btn" onClick={deleteTask}>Delete</button>
          </div>
        </>
      ) : (
        <form className="edit-form" onSubmit={saveEdit}>
          <input value={editTitle} onChange={e => setEditTitle(e.target.value)} placeholder="Titlu task" />
          <input type="number" step="0.1" value={editDevHours} onChange={e => setEditDevHours(e.target.value)} placeholder="Dev Hours" />
          <select value={editDevAssigned} onChange={e => setEditDevAssigned(e.target.value)}>
            <option value="">Dev: Nimeni</option>
            {Object.entries(programmers).map(([k,n]) => k.startsWith("p") && <option key={k} value={k}>{n}</option>)}
          </select>
          <input type="date" value={editStartDateDev} onChange={e => setEditStartDateDev(e.target.value)} />

          <input type="number" step="0.1" value={editQaHours} onChange={e => setEditQaHours(e.target.value)} placeholder="QA Hours" />
          <select value={editQaAssigned} onChange={e => setEditQaAssigned(e.target.value)}>
            <option value="">QA: Nimeni</option>
            {Object.entries(programmers).map(([k,n]) => k.startsWith("q") && <option key={k} value={k}>{n}</option>)}
          </select>
          <input type="date" value={editStartDateQA} onChange={e => setEditStartDateQA(e.target.value)} />

          <select value={editPriorityLevel} onChange={e => setEditPriorityLevel(e.target.value)}>
            <option value="high" style={{ color: "#ff0000" }}>High</option>
            <option value="medium" style={{ color: "#ffff00" }}>Medium</option>
            <option value="low" style={{ color: "#00ff00" }}>Low</option>
          </select>

          <div style={{ display: "flex", gap: 8 }}>
            <button type="submit" className="edit-btn">Save</button>
            <button type="button" onClick={() => setIsEditing(false)}>Cancel</button>
          </div>
        </form>
      )}
    </li>
  );
};

export default TaskItem;
