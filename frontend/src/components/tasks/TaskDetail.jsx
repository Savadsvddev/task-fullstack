import Modal from "../common/Modal.jsx";
import Avatar from "../common/Avatar.jsx";
import Icon from "../common/Icon.jsx";
import Badge from "../common/Badge.jsx";
import Button from "../common/Button.jsx";
import { useState, useEffect } from "react";
import { api, send } from "../../services/api.js";
import { prettyDate } from "../../utils/format.js";
import { statuses } from "../../constants/tasks.js";
export default function TaskDetail({ id, close, user, saved, edit, remove }) {
  const [task, setTask] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [draftStatus, setDraftStatus] = useState("");
  useEffect(() => {
    let active = true;
    api(`/tasks/${id}`)
      .then((t) => {
        if (active) {
          setTask(t);
          setDraftStatus(t.status);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [id]);
  async function updateStatus(e) {
    e.preventDefault();
    if (busy || draftStatus === task.status) return;
    setBusy(true);
    setError("");
    try {
      const result = await api(
        `/tasks/${id}/status`,
        send("PATCH", { status: draftStatus }),
      );
      setTask((t) => ({ ...t, status: result.status }));
      setDraftStatus(result.status);
      saved("Task status updated.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={task?.title || "Task details"}
      subtitle={`WL-${String(id).padStart(3, "0")}`}
      close={close}
      wide
    >
      {error && (
        <div role="alert" className="error-box">
          {error}
        </div>
      )}
      {!task ? (
        <div className="empty">
          {error ? "Unable to load this task." : "Loading task…"}
        </div>
      ) : (
        <>
          <div className="detail-meta">
            <div>
              <span>ASSIGNED TO</span>
              <div className="person-cell">
                <Avatar name={task.employee_name} id={task.employee_id} small />
                {task.employee_name}
              </div>
            </div>
            <div>
              <span>DUE DATE</span>
              <p>
                <Icon name="calendar" size={16} />
                {prettyDate(task.due_date)}
              </p>
            </div>
            <div>
              <span>PRIORITY</span>
              <Badge value={task.priority} />
            </div>
          </div>
          <div className="detail-description">
            <h3>Description</h3>
            <p>{task.description || "No description provided."}</p>
          </div>
          <form className="status-editor" onSubmit={updateStatus}>
            <label className="status-field">
              Task status
              <select
                value={draftStatus}
                disabled={busy}
                onChange={(e) => {
                  setDraftStatus(e.target.value);
                  setError("");
                }}
              >
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <Button
              type="submit"
              icon="check"
              disabled={busy || draftStatus === task.status}
            >
              {busy ? "Updating…" : "Update status"}
            </Button>
            {draftStatus !== task.status && (
              <p className="status-hint" role="status">
                Unsaved change. Click Update status to save.
              </p>
            )}
          </form>
          {user.type === "admin" && (
            <div className="detail-actions">
              <Button
                variant="secondary"
                icon="edit"
                onClick={() => edit(task)}
              >
                Edit task
              </Button>
              <Button
                variant="danger"
                icon="trash"
                onClick={() => remove(task)}
              >
                Delete task
              </Button>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
