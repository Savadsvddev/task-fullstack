import Brand from "../common/Brand.jsx";
import Icon from "../common/Icon.jsx";
import Avatar from "../common/Avatar.jsx";
import { useWorkspace } from "../../context/WorkspaceContext.jsx";
export default function Sidebar() {
  const {
    user,
    isAdmin,
    view,
    mobile,
    dashboard,
    setModal,
    navigate,
    count,
    logout,
  } = useWorkspace();
  return (
    <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
      <Brand />
      <button
        className="workspace-switch"
        onClick={() => setModal({ type: "workspace" })}
      >
        <span className="workspace-icon">W</span>
        <span>
          Worklane workspace
          <small>{isAdmin ? "Admin workspace" : "Employee workspace"}</small>
        </span>
        <Icon name="down" size={15} />
      </button>
      <span className="nav-label">WORKSPACE</span>
      <nav>
        {(isAdmin
          ? [
              ["Dashboard", "grid"],
              ["Employees", "people"],
              ["Tasks", "task"],
            ]
          : [["My Tasks", "task"]]
        ).map(([label, icon]) => (
          <button
            key={label}
            className={`nav-item ${view === label ? "active" : ""}`}
            onClick={() => navigate(label)}
          >
            <Icon name={icon} size={19} />
            <span>{label}</span>
            {label === "Employees" && dashboard && (
              <span className="nav-count">{dashboard.employees.total}</span>
            )}
            {label === "Tasks" && <span className="nav-count">{count}</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <span className="tip-icon">
            <Icon name="sun" size={22} />
          </span>
          <strong>A little clarity goes a long way.</strong>
          <p>
            Keep your team in sync.
            <br />
            Do your best work, together.
          </p>
          <button onClick={() => setModal({ type: "help" })}>
            Explore your workspace
            <Icon name="arrow" size={15} />
          </button>
          <span className="tip-decoration" />
        </div>
        <button className="nav-item" onClick={() => setModal({ type: "help" })}>
          <Icon name="help" size={19} />
          Help & getting started
          <Icon name="upRight" size={15} />
        </button>
        <div className="sidebar-user">
          <Avatar name={user.name} id={0} />
          <div>
            <strong>{user.name}</strong>
            <span>{isAdmin ? "Administrator" : "Employee"}</span>
          </div>
          <button
            className="icon-button"
            aria-label="Sign out"
            onClick={logout}
          >
            <Icon name="logout" size={19} />
          </button>
        </div>
      </div>
    </aside>
  );
}
