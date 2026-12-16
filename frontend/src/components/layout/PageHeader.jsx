import Icon from "../common/Icon.jsx";
import Button from "../common/Button.jsx";
import { useWorkspace } from "../../context/WorkspaceContext.jsx";
export default function PageHeader() {
  const { user, isAdmin, view, page, list, setModal, setToast } =
    useWorkspace();
  return (
    <div className="page-heading">
      <div>
        {view === "Dashboard" ? (
          <>
            <div className="greeting">YOUR WORKSPACE, AT A GLANCE</div>
            <h1>
              Good{" "}
              {new Date().getHours() < 12
                ? "morning"
                : new Date().getHours() < 17
                  ? "afternoon"
                  : "evening"}
              , {user.name.split(" ")[0]} <Icon name="sun" size={27} />
            </h1>
            <p>Here’s what’s happening with your team today.</p>
          </>
        ) : (
          <>
            <div className="greeting">
              {view === "Employees"
                ? "GOOD PEOPLE, GREAT WORK"
                : "A LITTLE PROGRESS, EVERY DAY"}
            </div>
            <h1>
              {view === "Employees"
                ? "Your people. Your team."
                : isAdmin
                  ? "Every task, in one place."
                  : "Your work, in focus."}
            </h1>
            <p>
              {view === "Employees"
                ? "Meet the people making things happen."
                : isAdmin
                  ? "Keep your team aligned and work moving forward."
                  : "A clear view of your assignments and what comes next."}
            </p>
          </>
        )}
      </div>
      <div className="heading-actions">
        {isAdmin && (
          <Button
            variant="secondary"
            icon="download"
            onClick={() => {
              const rows = list.items;
              const keys =
                view === "Employees"
                  ? ["name", "email", "department", "status"]
                  : [
                      "title",
                      "employee_name",
                      "status",
                      "priority",
                      "due_date",
                    ];
              const csv = [keys, ...rows.map((r) => keys.map((k) => r[k]))]
                .map((r) =>
                  r
                    .map(
                      (v) => '"' + String(v ?? "").replaceAll('"', '""') + '"',
                    )
                    .join(","),
                )
                .join("\r\n");
              const url = URL.createObjectURL(
                new Blob(["\uFEFF" + csv], {
                  type: "text/csv;charset=utf-8",
                }),
              );
              const a = document.createElement("a");
              a.href = url;
              a.download = `worklane-${view.toLowerCase()}-page-${page}.csv`;
              a.click();
              URL.revokeObjectURL(url);
              setToast("Current page exported as CSV.");
            }}
          >
            Export
          </Button>
        )}
        {isAdmin && (
          <Button
            icon="plus"
            onClick={() =>
              setModal({
                type: view === "Employees" ? "employee" : "task",
              })
            }
          >
            {view === "Employees" ? "Add employee" : "Create task"}
          </Button>
        )}
      </div>
    </div>
  );
}
