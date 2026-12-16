import Icon from "../common/Icon.jsx";
import Button from "../common/Button.jsx";
import Avatar from "../common/Avatar.jsx";
import Badge from "../common/Badge.jsx";
import TaskTable from "../tasks/TaskTable.jsx";
import Pagination from "../common/Pagination.jsx";
import { statuses } from "../../constants/tasks.js";
import { useWorkspace } from "../../context/WorkspaceContext.jsx";
export default function DirectoryPanel() {
  const {
    isAdmin,
    view,
    search,
    setSearch,
    filter,
    setFilter,
    priority,
    setPriority,
    sort,
    setSort,
    page,
    setPage,
    list,
    loading,
    setModal,
    limit,
    activatingIds,
    activateEmployee,
  } = useWorkspace();
  return (
    <section className="panel directory-panel">
      <div className="list-tabs">
        <button
          className={!filter ? "active" : ""}
          onClick={() => {
            setFilter("");
            setPage(1);
          }}
        >
          All {view === "Employees" ? "employees" : "tasks"}{" "}
          <span>{list.total}</span>
        </button>
        {(view === "Employees" ? ["Active", "Inactive"] : statuses).map((s) => (
          <button
            key={s}
            className={filter === s ? "active" : ""}
            onClick={() => {
              setFilter(s);
              setPage(1);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="list-toolbar">
        <div className="search-field">
          <Icon name="search" size={18} />
          <input
            aria-label={`Search ${view.toLowerCase()}`}
            placeholder={
              view === "Employees"
                ? "Search by name or email…"
                : "Search tasks…"
            }
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {search && (
            <button
              className="icon-button"
              aria-label="Clear search"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
            >
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
        <div className="filter-actions">
          {view !== "Employees" && (
            <>
              <select
                aria-label="Filter priority"
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All priorities</option>
                {["Low", "Medium", "High"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <select
                aria-label="Sort tasks"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              >
                <option value="newest">Newest first</option>
                <option value="due">Due date</option>
                <option value="priority">Priority</option>
              </select>
            </>
          )}
          <span className="results-count">
            <span role="status">
              {loading
                ? "Updating…"
                : `${list.total} ${view === "Employees" ? "people" : "tasks"}`}
            </span>
          </span>
        </div>
      </div>
      {!list.items.length ? (
        <div className="empty">
          <span className="empty-icon">
            <Icon name={view === "Employees" ? "people" : "task"} size={30} />
          </span>
          <h3>
            {search || filter || priority
              ? "No matches found"
              : "A fresh start"}
          </h3>
          <p>
            {search || filter || priority
              ? "Try another search or clear your filters."
              : isAdmin
                ? "Add your first item to get things moving."
                : "Your assigned tasks will appear here."}
          </p>
          {(search || filter || priority) && (
            <Button
              variant="secondary"
              onClick={() => {
                setSearch("");
                setFilter("");
                setPriority("");
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : view === "Employees" ? (
        <div className="table-scroll">
          <table className="employee-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Department</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div className="person-cell">
                      <Avatar name={e.name} id={e.id} />
                      <span>
                        <strong>{e.name}</strong>
                        <small>{e.email}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className="department-tag">{e.department}</span>
                  </td>
                  <td className="muted">{e.phone || "—"}</td>
                  <td>
                    <Badge value={e.status} />
                  </td>
                  <td>
                    <div className="row-actions">
                      {e.status === "Inactive" && (
                        <button
                          className="button secondary"
                          aria-label={`Activate ${e.name}`}
                          disabled={activatingIds.includes(e.id)}
                          onClick={() => activateEmployee(e)}
                        >
                          <Icon name="checkCircle" size={16} />
                          {activatingIds.includes(e.id)
                            ? "Activating…"
                            : "Activate"}
                        </button>
                      )}
                      <button
                        className="icon-button"
                        aria-label={`Edit ${e.name}`}
                        onClick={() => setModal({ type: "employee", item: e })}
                      >
                        <Icon name="edit" size={17} />
                      </button>
                      {e.status === "Active" && (
                        <button
                          className="icon-button"
                          aria-label={`Deactivate ${e.name}`}
                          onClick={() =>
                            setModal({
                              type: "confirm",
                              kind: "employee",
                              item: e,
                            })
                          }
                        >
                          <Icon name="logout" size={17} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <TaskTable
          tasks={list.items}
          open={(id) => setModal({ type: "detail", id })}
        />
      )}
      <Pagination
        page={page}
        total={list.total}
        limit={limit}
        onPage={setPage}
      />
    </section>
  );
}
