import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import PageLoading from "../components/common/PageLoading.jsx";
import { homePath, paths } from "./routeConfig.js";
export default function ProtectedRoute({ role }) {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return <PageLoading />;
  if (!user)
    return (
      <Navigate to={paths.login} state={{ from: location.pathname }} replace />
    );
  if (role && user.type !== role)
    return <Navigate to={homePath(user.type)} replace />;
  return <Outlet />;
}
