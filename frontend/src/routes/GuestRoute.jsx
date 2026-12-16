import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import LoginPage from "../pages/LoginPage.jsx";
import PageLoading from "../components/common/PageLoading.jsx";
import { canAccessPath, homePath } from "./routeConfig.js";
export default function GuestRoute() {
  const { user, checking, login } = useAuth();
  const location = useLocation();
  if (checking) return <PageLoading />;
  if (user)
    return (
      <Navigate
        to={
          canAccessPath(user.type, location.state?.from)
            ? location.state.from
            : homePath(user.type)
        }
        replace
      />
    );
  return <LoginPage onLogin={login} />;
}
