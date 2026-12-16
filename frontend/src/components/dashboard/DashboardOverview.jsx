import Icon from "../common/Icon.jsx";
import Trend from "./TaskTrend.jsx";
import TaskTable from "../tasks/TaskTable.jsx";
import Avatar from "../common/Avatar.jsx";
import Badge from "../common/Badge.jsx";
import { useState } from "react";
import { prettyDate } from "../../utils/format.js";
export default function Dashboard({
  data,
  tasks,
  navigate,
  open,
  newTask,
  newEmployee,
}) {
  const [range, setRange] = useState("week");
  const summary = Object.fromEntries(
      data.summary.map((s) => [s.status, Number(s.count)]),
    ),
    total = Object.values(summary).reduce((a, b) => a + b, 0);
  const complete = summary.Completed || 0,
    progress = summary["In Progress"] || 0,
    pending = summary.Pending || 0;
  const stats = [
    [
      "Total employees",
      Number(data.employees.total),
      "people",
      "peach",
      `${data.employees.active || 0} active members`,
      "Employees",
    ],
    ["Total tasks", total, "task", "blue", "Across your workspace", "Tasks"],
    [
      "Completed",
      complete,
      "checkCircle",
      "green",
      `${total ? Math.round((complete / total) * 100) : 0}% of all tasks`,
      "Completed",
    ],
    [
      "In progress",
      progress,
      "clock",
      "yellow",
      "Moving things forward",
      "In Progress",
    ],
  ];
  return (
    <>
      <div className="stats-grid">
        {stats.map(([title, value, icon, color, note, target]) => (
          <button
            className="stat-card"
            key={title}
            onClick={() => navigate(target)}
          >
            <div className="stat-label">
              <span>{title}</span>
              <span className={`stat-icon ${color}`}>
                <Icon name={icon} />
              </span>
            </div>
            <div className="stat-value">
              {value}
              <span className="stat-mini-chart">
                <svg viewBox="0 0 84 30" aria-hidden="true">
                  <path
                    d={
                      icon === "clock"
                        ? "M1 24 14 20 24 24 37 12 49 16 60 6 72 9 83 2"
                        : "M1 26 14 22 25 24 37 13 49 16 61 8 72 11 83 2"
                    }
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                </svg>
              </span>
            </div>
            <span className="stat-note">
              <span className={`note-dot ${color}`} />
              {note}
            </span>
          </button>
        ))}
      </div>
      <div className="charts-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h2>Task overview</h2>
              <p>A little progress, every day.</p>
            </div>
            <select
              aria-label="Chart date range"
              value={range}
              onChange={(e) => setRange(e.target.value)}
            >
              <option value="week">Last 7 days</option>
              <option value="fortnight">Last 14 days</option>
            </select>
          </div>
          <div className="chart-legend">
            <span>
              <i className="legend-dot green-dot" />
              Total tasks due
            </span>
            <span>
              <i className="legend-dot peach-dot" />
              Completed
            </span>
          </div>
          <Trend trend={data.trend} range={range} />
        </section>
        <section className="panel status-panel">
          <div className="panel-heading">
            <div>
              <h2>Task distribution</h2>
              <p>Everything in its right place.</p>
            </div>
            <Icon name="layers" size={18} />
          </div>
          <div className="donut-wrap">
            <div
              className="donut"
              style={{
                background: total
                  ? `conic-gradient(#397e6c 0 ${(complete / total) * 100}%, #efbc75 ${(complete / total) * 100}% ${((complete + progress) / total) * 100}%, #e9edeb ${((complete + progress) / total) * 100}% 100%)`
                  : "#e9edeb",
              }}
            >
              <div>
                <strong>{total}</strong>
                <span>Total tasks</span>
              </div>
            </div>
            <span className="donut-caption">
              <Icon name="checkCircle" size={14} />
              {total ? Math.round((complete / total) * 100) : 0}% completed
            </span>
          </div>
          <div className="distribution-legend">
            {[
              ["Completed", complete, "green-dot"],
              ["In progress", progress, "yellow-dot"],
              ["Pending", pending, "gray-dot"],
            ].map(([label, n, color]) => (
              <div key={label}>
                <span>
                  <i className={`legend-dot ${color}`} />
                  {label}
                </span>
                <strong>{n}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="lower-grid">
        <section className="panel recent-panel">
          <div className="panel-heading">
            <div>
              <h2>
                Recent tasks <span className="count-pill">{total}</span>
              </h2>
              <p>Keep an eye on what’s moving.</p>
            </div>
            <button className="text-button" onClick={() => navigate("Tasks")}>
              View all tasks
              <Icon name="arrow" size={15} />
            </button>
          </div>
          <TaskTable tasks={tasks.slice(0, 5)} open={open} compact />
          {!tasks.length && (
            <div className="empty">
              No tasks yet. Create your first task to get started.
            </div>
          )}
        </section>
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Task focus</h2>
              <p>A few next steps for your team.</p>
            </div>
            <span className="live-dot" title="Latest activity" />
          </div>
          <div className="activities">
            {tasks.some((t) => t.status !== "Completed") ? (
              tasks
                .filter((t) => t.status !== "Completed")
                .slice(0, 3)
                .map((a) => (
                  <button
                    className="activity"
                    key={a.id}
                    onClick={() => open(a.id)}
                  >
                    <Avatar name={a.employee_name} id={a.employee_id} small />
                    <span>
                      <span>
                        <strong>{a.title}</strong>
                      </span>
                      <small>
                        {a.employee_name} · Due {prettyDate(a.due_date)}
                      </small>
                      <Badge value={a.status} />
                    </span>
                  </button>
                ))
            ) : (
              <div className="empty compact">
                <Icon name="checkCircle" />
                <p>Your recent tasks are all completed.</p>
              </div>
            )}
          </div>
          <div className="quick-actions">
            <span>MAKE ROOM FOR GREAT WORK</span>
            <p>Your next step starts here.</p>
            <div>
              <button onClick={newEmployee}>
                <Icon name="people" size={16} />
                Add employee
              </button>
              <button onClick={newTask}>
                <Icon name="plus" size={16} />
                Create task
              </button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
