import { Outlet } from "react-router-dom";
import {
  WorkspaceProvider,
  useWorkspace,
} from "../context/WorkspaceContext.jsx";
import Sidebar from "../components/layout/Sidebar.jsx";
import Topbar from "../components/layout/Topbar.jsx";
import PageHeader from "../components/layout/PageHeader.jsx";
import PageFooter from "../components/layout/PageFooter.jsx";
import WorkspaceDialogs from "../components/layout/WorkspaceDialogs.jsx";
function WorkspaceContent() {
  const {
    mobile,
    setMobile,
    error,
    setVersion,
    loading,
    list,
    search,
    filter,
    priority,
  } = useWorkspace();
  return (
    <div className="app-shell">
      {mobile && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <Sidebar />
      <div className="main-shell">
        <Topbar />
        <main>
          <PageHeader />
          {error && (
            <div role="alert" className="error-box">
              {error}
              <button onClick={() => setVersion((v) => v + 1)}>
                Try again
              </button>
            </div>
          )}
          {loading && !list.items.length && !search && !filter && !priority ? (
            <div className="content-loading">
              <span className="spinner" />
              Getting everything ready…
            </div>
          ) : (
            <Outlet />
          )}
          <PageFooter />
        </main>
      </div>
      <WorkspaceDialogs />
    </div>
  );
}
export default function WorkspaceLayout() {
  return (
    <WorkspaceProvider>
      <WorkspaceContent />
    </WorkspaceProvider>
  );
}
