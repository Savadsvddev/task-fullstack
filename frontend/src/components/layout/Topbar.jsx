import Icon from "../common/Icon.jsx";
import Avatar from "../common/Avatar.jsx";
import { useWorkspace } from "../../context/WorkspaceContext.jsx";
export default function Topbar() {
  const { user, isAdmin, view, setMobile, popup, setPopup, navigate, logout } =
    useWorkspace();
  return (
    <header className="topbar">
      <div className="breadcrumb">
        <button
          className="icon-button mobile-menu"
          aria-label="Open navigation"
          onClick={() => setMobile(true)}
        >
          <Icon name="menu" />
        </button>
        <span>Workspace</span>
        <Icon name="chevron" size={13} />
        <strong>{view}</strong>
      </div>
      <div className="topbar-actions">
        <span className="today-date">
          <Icon name="calendar" size={16} />
          {new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
        <span className="topbar-divider" />
        <button
          className={`icon-button notification-button ${popup === "notifications" ? "selected" : ""}`}
          aria-label="Notifications"
          onClick={() =>
            setPopup((p) => (p === "notifications" ? "" : "notifications"))
          }
        >
          <Icon name="bell" size={20} />
          <i />
        </button>
        <button
          className="profile-button"
          aria-label="Open account menu"
          onClick={() => setPopup((p) => (p === "profile" ? "" : "profile"))}
        >
          <Avatar name={user.name} id={0} small />
          <Icon name="down" size={13} />
        </button>
      </div>
      {popup && (
        <>
          <button
            className="popup-dismiss"
            aria-label="Close menu"
            onClick={() => setPopup("")}
          />
          <div className="topbar-popup">
            {popup === "profile" ? (
              <>
                <strong>{user.name}</strong>
                <p>{user.email}</p>
                <span className="role-tag">
                  <Icon name="shield" size={14} />
                  {user.type}
                </span>
                <button onClick={logout}>
                  <Icon name="logout" size={17} />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <strong>You’re all caught up</strong>
                <p>
                  Your task assignments are available in{" "}
                  {isAdmin ? "Tasks" : "My Tasks"}.
                </p>
                <button onClick={() => navigate("Tasks")}>
                  Go to tasks
                  <Icon name="arrow" size={16} />
                </button>
              </>
            )}
          </div>
        </>
      )}
    </header>
  );
}
