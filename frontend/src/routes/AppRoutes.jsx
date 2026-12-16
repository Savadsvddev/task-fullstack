import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute.jsx";
import GuestRoute from "./GuestRoute.jsx";
import WorkspaceLayout from "../layouts/WorkspaceLayout.jsx";
import DashboardPage from "../pages/DashboardPage.jsx";
import EmployeesPage from "../pages/EmployeesPage.jsx";
import TasksPage from "../pages/TasksPage.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { homePath, paths } from "./routeConfig.js";
export default function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path={paths.login} element={<GuestRoute />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<ProtectedRoute role="admin" />}>
          <Route element={<WorkspaceLayout />}>
            <Route path={paths.dashboard} element={<DashboardPage />} />
            <Route path={paths.employees} element={<EmployeesPage />} />
            <Route path={paths.tasks} element={<TasksPage />} />
          </Route>
        </Route>
        <Route element={<ProtectedRoute role="employee" />}>
          <Route element={<WorkspaceLayout />}>
            <Route path={paths.myTasks} element={<TasksPage />} />
          </Route>
        </Route>
      </Route>
      <Route
        path="*"
        element={
          <Navigate to={user ? homePath(user.type) : paths.login} replace />
        }
      />
    </Routes>
  );
}
