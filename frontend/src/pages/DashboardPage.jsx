import DashboardOverview from "../components/dashboard/DashboardOverview.jsx";
import { useWorkspace } from "../context/WorkspaceContext.jsx";
export default function DashboardPage() {
  const { dashboard, dashboardLoading, list, navigate, setModal } =
    useWorkspace();
  if (!dashboard && dashboardLoading)
    return (
      <div className="content-loading">
        <span className="spinner" />
        Loading dashboard…
      </div>
    );
  if (!dashboard)
    return (
      <div className="empty">
        The dashboard is unavailable. Please try again.
      </div>
    );
  return (
    <DashboardOverview
      data={dashboard}
      tasks={list.items}
      navigate={navigate}
      open={(id) => setModal({ type: "detail", id })}
      newTask={() => setModal({ type: "task" })}
      newEmployee={() => setModal({ type: "employee" })}
    />
  );
}
