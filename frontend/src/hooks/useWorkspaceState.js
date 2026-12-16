import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api, send } from "../services/api.js";
import { statuses } from "../constants/tasks.js";
import { pathForView, viewForPath } from "../routes/routeConfig.js";

export default function useWorkspaceState() {
  const { user, logout } = useAuth();
  const { pathname, search: routeSearch } = useLocation();
  const routerNavigate = useNavigate();
  const view = viewForPath(pathname),
    isAdmin = user.type === "admin";
  const endpoint = view === "Employees" ? "employees" : "tasks";
  const limit = view === "Dashboard" ? 6 : 8;
  const [mobile, setMobile] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(isAdmin);
  const [activatingIds, setActivatingIds] = useState([]);
  const activationRequests = useRef(new Set());
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState(""),
    [priority, setPriority] = useState(""),
    [sort, setSort] = useState("newest"),
    [page, setPage] = useState(1),
    [version, setVersion] = useState(0);
  const [resource, setResource] = useState({
      endpoint: null,
      items: [],
      total: 0,
    }),
    [dashboard, setDashboard] = useState(null),
    [fetching, setFetching] = useState(true),
    [error, setError] = useState("");
  const [modal, setModal] = useState(null),
    [toast, setToast] = useState(""),
    [popup, setPopup] = useState("");
  const list =
    resource.endpoint === endpoint ? resource : { items: [], total: 0 };
  const loading = fetching || resource.endpoint !== endpoint;
  const count =
    dashboard?.summary.reduce((n, s) => n + Number(s.count), 0) || 0;
  useEffect(() => {
    const selected = new URLSearchParams(routeSearch).get("status") || "";
    setSearch("");
    setFilter(statuses.includes(selected) ? selected : "");
    setPriority("");
    setPage(1);
    setMobile(false);
    setPopup("");
    setModal(null);
    window.scrollTo(0, 0);
  }, [pathname, routeSearch]);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(timeout);
  }, [toast]);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setFetching(true);
    setError("");
    const params = new URLSearchParams({
      page,
      limit,
      search,
      ...(filter ? { status: filter } : {}),
      ...(endpoint === "tasks"
        ? { sort, ...(priority ? { priority } : {}) }
        : {}),
    });
    api(`/${endpoint}?${params}`, { signal: controller.signal })
      .then((result) => {
        if (active) {
          setResource({ ...result, endpoint });
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setFetching(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [
    pathname,
    endpoint,
    page,
    limit,
    search,
    filter,
    priority,
    sort,
    version,
  ]);
  // Summary counts refresh independently; filters and pagination never wait for them.
  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    const controller = new AbortController();
    setDashboardLoading(true);
    api("/dashboard", { signal: controller.signal })
      .then((summary) => {
        if (active) setDashboard(summary);
      })
      .catch(() => {
        if (active) setDashboard(null);
      })
      .finally(() => {
        if (active) setDashboardLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [isAdmin, version]);
  function navigate(target) {
    const status = statuses.includes(target) ? target : "";
    const path = pathForView(user.type, status ? "Tasks" : target);
    setVersion((v) => v + 1);
    setSearch("");
    setFilter(status);
    setPriority("");
    setPage(1);
    setMobile(false);
    setPopup("");
    setModal(null);
    routerNavigate(
      path + (status ? "?status=" + encodeURIComponent(status) : ""),
    );
  }
  function saved(message, change) {
    if (change?.resource === "tasks" && change.item) {
      const updated = change.item;
      if (change.created) {
        // Show a confirmed new task immediately when the default first page is visible.
        if (
          page === 1 &&
          sort === "newest" &&
          !filter &&
          !priority &&
          !search
        ) {
          setResource((previous) =>
            previous.endpoint === "tasks"
              ? {
                  ...previous,
                  items: [updated, ...previous.items].slice(0, limit),
                  total: previous.total + 1,
                }
              : previous,
          );
        }
        setPage(1);
        setSort("newest");
        setFilter("");
        setPriority("");
        setSearch("");
      } else {
        setResource((previous) =>
          previous.endpoint === "tasks"
            ? {
                ...previous,
                items: previous.items.map((item) =>
                  item.id === updated.id ? updated : item,
                ),
              }
            : previous,
        );
      }
    }
    if (change?.resource === "employees" && change.item) {
      if (
        resource.endpoint === "employees" &&
        filter &&
        change.item.status !== filter &&
        resource.items.length === 1 &&
        resource.items[0].id === change.item.id &&
        page > 1
      )
        setPage((p) => p - 1);
      // Apply confirmed data immediately, then refresh pagination and counts in the background.
      setResource((previous) => {
        if (
          previous.endpoint !== "employees" ||
          !previous.items.some((item) => item.id === change.item.id)
        )
          return previous;
        const excluded = filter && change.item.status !== filter;
        return {
          ...previous,
          items: excluded
            ? previous.items.filter((item) => item.id !== change.item.id)
            : previous.items.map((item) =>
                item.id === change.item.id ? change.item : item,
              ),
          total: excluded ? Math.max(0, previous.total - 1) : previous.total,
        };
      });
    }
    setVersion((v) => v + 1);
    setToast(message);
  }
  async function confirmDelete() {
    setError("");
    try {
      await api(
        modal.kind === "employee"
          ? `/employees/${modal.item.id}`
          : `/tasks/${modal.item.id}`,
        { method: "DELETE" },
      );
      setModal(null);
      saved(
        modal.kind === "employee" ? "Employee deactivated." : "Task deleted.",
      );
      setPage(1);
    } catch (e) {
      setToast(e.message);
    }
  }
  async function activateEmployee(employee) {
    if (activationRequests.current.has(employee.id)) return;
    activationRequests.current.add(employee.id);
    setActivatingIds([...activationRequests.current]);
    setError("");
    try {
      const updated = await api(
        `/employees/${employee.id}/status`,
        send("PATCH", { status: "Active" }),
      );
      saved(`${employee.name} activated.`, {
        resource: "employees",
        item: updated,
      });
    } catch (error) {
      setError(error.message);
    } finally {
      activationRequests.current.delete(employee.id);
      setActivatingIds([...activationRequests.current]);
    }
  }
  return {
    user,
    logout,
    isAdmin,
    view,
    mobile,
    setMobile,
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
    version,
    setVersion,
    list,
    dashboard,
    dashboardLoading,
    loading,
    error,
    setError,
    modal,
    setModal,
    toast,
    setToast,
    popup,
    setPopup,
    limit,
    navigate,
    saved,
    confirmDelete,
    count,
    activatingIds,
    activateEmployee,
  };
}
