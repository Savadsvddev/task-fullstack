export const paths = {
  login: "/login",
  dashboard: "/admin/dashboard",
  employees: "/admin/employees",
  tasks: "/admin/tasks",
  myTasks: "/employee/tasks",
};
export const pageRoutes = [
  { path: paths.dashboard, label: "Dashboard", role: "admin", icon: "grid" },
  { path: paths.employees, label: "Employees", role: "admin", icon: "people" },
  { path: paths.tasks, label: "Tasks", role: "admin", icon: "task" },
  { path: paths.myTasks, label: "My Tasks", role: "employee", icon: "task" },
];
export const homePath = (type) =>
  type === "admin" ? paths.dashboard : paths.myTasks;
export const canAccessPath = (type, pathname) =>
  pageRoutes.some((route) => route.role === type && route.path === pathname);
export const viewForPath = (pathname) =>
  pageRoutes.find((route) => route.path === pathname)?.label || "Dashboard";
export function pathForView(type, label) {
  return (
    pageRoutes.find((route) => route.role === type && route.label === label)
      ?.path || (type === "admin" ? paths.tasks : paths.myTasks)
  );
}
