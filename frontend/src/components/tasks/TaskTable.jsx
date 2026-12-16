import Avatar from "../common/Avatar.jsx";
import Badge from "../common/Badge.jsx";
import Icon from "../common/Icon.jsx";
import { prettyDate } from "../../utils/format.js";
export default function TaskTable({ tasks, open, compact = false }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Task name</th>
            <th>Assigned to</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Due date</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id} onClick={() => open(task.id)}>
              <td>
                <button
                  className="task-link"
                  onClick={(e) => {
                    e.stopPropagation();
                    open(task.id);
                  }}
                >
                  {!compact && (
                    <span className="task-ref">
                      WL-{String(task.id).padStart(3, "0")}
                    </span>
                  )}
                  {task.title}
                </button>
              </td>
              <td>
                <div className="person-cell">
                  <Avatar
                    name={task.employee_name}
                    id={task.employee_id}
                    small
                  />
                  <span>{task.employee_name}</span>
                </div>
              </td>
              <td>
                <Badge value={task.status} />
              </td>
              <td>
                <span className={`priority ${task.priority.toLowerCase()}`}>
                  <span className="priority-bars">
                    <i />
                    <i />
                    <i />
                  </span>
                  {task.priority}
                </span>
              </td>
              <td
                className={
                  task.status !== "Completed" &&
                  task.due_date.slice(0, 10) <
                    new Date().toISOString().slice(0, 10)
                    ? "overdue"
                    : "date-cell"
                }
              >
                {prettyDate(task.due_date)}
              </td>
              <td>
                <button
                  className="icon-button"
                  aria-label={`View ${task.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    open(task.id);
                  }}
                >
                  <Icon name="chevron" size={16} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
