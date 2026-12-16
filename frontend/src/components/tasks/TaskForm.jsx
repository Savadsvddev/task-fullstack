import Modal from "../common/Modal.jsx";
import Button from "../common/Button.jsx";
import { useState, useEffect, useRef } from "react";
import { api, send } from "../../services/api.js";
import { statuses } from "../../constants/tasks.js";
export default function TaskForm({ task, close, saved }) {
  const submitting = useRef(false);
  const [assignee, setAssignee] = useState(task?.employee_id || "");
  const [employees, setEmployees] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function load() {
      try {
        let items = [],
          page = 1,
          result;
        do {
          result = await api(
            `/employees?status=Active&limit=100&page=${page++}`,
            { signal: controller.signal },
          );
          items.push(...result.items);
        } while (
          active &&
          result.items.length > 0 &&
          items.length < result.total
        );
        if (active) setEmployees(items);
      } catch (e) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);
  async function submit(e) {
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const updated = await api(
        task ? `/tasks/${task.id}` : "/tasks",
        send(task ? "PUT" : "POST", Object.fromEntries(new FormData(e.target))),
      );
      saved(task ? "Task updated." : "Task created.", {
        resource: "tasks",
        item: updated,
        created: !task,
      });
      close();
    } catch (e) {
      setError(e.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <Modal
      title={task ? "Edit task" : "Make something happen"}
      subtitle={
        task
          ? "Update the details and keep things moving."
          : "A clear task is the first step to great work."
      }
      close={close}
    >
      <form className="form" onSubmit={submit}>
        {error && (
          <div className="error-box" role="alert">
            {error}
          </div>
        )}
        <label>
          Task name
          <input
            name="title"
            required
            maxLength={180}
            defaultValue={task?.title}
            placeholder="What needs to be done?"
            autoFocus
          />
        </label>
        <label>
          Description
          <textarea
            name="description"
            rows={3}
            maxLength={10000}
            defaultValue={task?.description}
            placeholder="Give your team a little context…"
          />
        </label>
        <label>
          Assign to
          <select
            name="employee_id"
            required
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            disabled={loading}
          >
            <option value="">
              {loading ? "Loading employees…" : "Select an active employee"}
            </option>
            {task && !employees.some((e) => e.id === task.employee_id) && (
              <option value={task.employee_id}>
                {task.employee_name} (inactive; existing assignment)
              </option>
            )}
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} · {e.department}
              </option>
            ))}
          </select>
        </label>
        <div className="form-row">
          <label>
            Due date
            <input
              name="due_date"
              type="date"
              required
              defaultValue={task?.due_date?.slice(0, 10)}
            />
          </label>
          <label>
            Priority
            <select name="priority" defaultValue={task?.priority || "Medium"}>
              {["Low", "Medium", "High"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Status
          <select name="status" defaultValue={task?.status || "Pending"}>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <div className="form-footer">
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={busy || loading || (!employees.length && !task)}
          >
            {busy ? "Saving…" : task ? "Save changes" : "Create task"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
