import Icon from "../common/Icon.jsx";
import EmployeeForm from "../employees/EmployeeForm.jsx";
import TaskForm from "../tasks/TaskForm.jsx";
import TaskDetail from "../tasks/TaskDetail.jsx";
import Modal from "../common/Modal.jsx";
import Button from "../common/Button.jsx";
import Badge from "../common/Badge.jsx";
import { useWorkspace } from "../../context/WorkspaceContext.jsx";
export default function WorkspaceDialogs() {
  const {
    user,
    isAdmin,
    modal,
    setModal,
    toast,
    setToast,
    saved,
    confirmDelete,
  } = useWorkspace();
  return (
    <>
      {toast && (
        <div className="toast" role="status">
          <Icon name="checkCircle" size={19} />
          {toast}
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      {modal?.type === "employee" && isAdmin && (
        <EmployeeForm
          employee={modal.item}
          close={() => setModal(null)}
          saved={saved}
        />
      )}
      {modal?.type === "task" && isAdmin && (
        <TaskForm
          task={modal.item}
          close={() => setModal(null)}
          saved={saved}
        />
      )}
      {modal?.type === "detail" && (
        <TaskDetail
          id={modal.id}
          user={user}
          close={() => setModal(null)}
          saved={saved}
          edit={(task) => setModal({ type: "task", item: task })}
          remove={(task) =>
            setModal({ type: "confirm", kind: "task", item: task })
          }
        />
      )}
      {modal?.type === "confirm" && (
        <Modal
          title={
            modal.kind === "employee"
              ? "Deactivate employee?"
              : "Delete this task?"
          }
          subtitle={
            modal.kind === "employee"
              ? "They will lose access and cannot receive new tasks. Existing work is kept."
              : "This permanently removes the task."
          }
          close={() => setModal(null)}
        >
          <p className="confirm-name">{modal.item.name || modal.item.title}</p>
          <div className="form-footer">
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              {modal.kind === "employee"
                ? "Deactivate employee"
                : "Delete task"}
            </Button>
          </div>
        </Modal>
      )}
      {modal?.type === "help" && (
        <Modal
          title="A little clarity. A lot of progress."
          subtitle="Welcome to your Worklane workspace."
          close={() => setModal(null)}
        >
          <div className="help-list">
            {(isAdmin
              ? [
                  [
                    "people",
                    "Bring your team together",
                    "Add employees, manage their details, and deactivate accounts when needed.",
                  ],
                  [
                    "task",
                    "Give every task a clear next step",
                    "Create tasks, assign active team members, and set priorities and deadlines.",
                  ],
                  [
                    "chart",
                    "See the bigger picture",
                    "Track progress on the dashboard and export the current table page.",
                  ],
                ]
              : [
                  [
                    "task",
                    "Your assignments, in one place",
                    "Search and filter your tasks to find your next step.",
                  ],
                  [
                    "checkCircle",
                    "Keep everyone up to date",
                    "Choose a task status, then click Update status to save your progress.",
                  ],
                  [
                    "calendar",
                    "Plan your next step",
                    "Review each task’s description, priority, and due date to organize your work.",
                  ],
                ]
            ).map(([icon, title, copy]) => (
              <div key={title}>
                <span className="stat-icon green">
                  <Icon name={icon} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {modal?.type === "workspace" && (
        <Modal
          title="Your workspace"
          subtitle="One team. A shared place to move forward."
          close={() => setModal(null)}
        >
          <div className="workspace-detail">
            <span className="workspace-icon">W</span>
            <h3>Worklane workspace</h3>
            <p>
              You are signed in as <strong>{user.name}</strong>.
            </p>
            <Badge
              value={user.type === "admin" ? "Administrator" : "Employee"}
            />
            <p className="muted">
              Your access is managed by your administrator.
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
