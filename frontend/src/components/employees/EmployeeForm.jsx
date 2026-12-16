import Modal from "../common/Modal.jsx";
import Button from "../common/Button.jsx";
import { useState } from "react";
import { api, send } from "../../services/api.js";
export default function EmployeeForm({ employee, close, saved }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const body = Object.fromEntries(new FormData(e.target));
    const statusOnly =
      employee &&
      !body.password &&
      ["name", "email", "phone", "department"].every(
        (key) => (body[key] || "").trim() === (employee[key] || "").trim(),
      );
    try {
      const updated = await api(
        statusOnly
          ? `/employees/${employee.id}/status`
          : employee
            ? `/employees/${employee.id}`
            : "/employees",
        send(
          statusOnly ? "PATCH" : employee ? "PUT" : "POST",
          statusOnly ? { status: body.status } : body,
        ),
      );
      saved(employee ? "Employee updated." : "Employee added.", {
        resource: "employees",
        item: updated,
      });
      close();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={employee ? "Edit employee" : "Welcome someone new"}
      subtitle={
        employee
          ? "Keep your team details up to date."
          : "Add a new person to your workspace."
      }
      close={close}
    >
      <form onSubmit={submit} className="form">
        {error && (
          <div className="error-box" role="alert">
            {error}
          </div>
        )}
        <label>
          Full name
          <input
            name="name"
            required
            maxLength={120}
            defaultValue={employee?.name}
            placeholder="e.g. Olivia Rhye"
            autoFocus
          />
        </label>
        <label>
          Email address
          <input
            name="email"
            type="email"
            required
            maxLength={190}
            defaultValue={employee?.email}
            placeholder="name@company.com"
          />
        </label>
        <div className="form-row">
          <label>
            Department
            <select
              name="department"
              defaultValue={employee?.department || "Engineering"}
            >
              {[
                "Engineering",
                "Design",
                "Marketing",
                "Operations",
                "Finance",
                "People",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Phone
            <input
              name="phone"
              maxLength={40}
              defaultValue={employee?.phone}
              placeholder="+1 (415) 555-0123"
            />
          </label>
        </div>
        <label>
          {employee ? "New password (optional)" : "Initial password"}
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required={!employee}
            minLength={10}
            maxLength={128}
            placeholder="At least 10 characters"
          />
        </label>
        <label>
          Account status
          <select name="status" defaultValue={employee?.status || "Active"}>
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </label>
        <div className="form-footer">
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button disabled={busy} type="submit">
            {busy ? "Saving…" : employee ? "Save changes" : "Add employee"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
