export const employeeSelect =
  "SELECT e.id, e.user_id, u.name, u.email, u.status, e.phone, e.department, u.created_at FROM employees e JOIN users u ON u.id=e.user_id";
export const taskSelect =
  "SELECT t.*, u.name AS employee_name, u.email AS employee_email, e.department FROM tasks t JOIN employees e ON e.id=t.employee_id JOIN users u ON u.id=e.user_id";
export const publicUser =
  "SELECT u.id,u.name,u.email,u.type,u.status,e.id AS employee_id FROM users u LEFT JOIN employees e ON e.user_id=u.id";
export const statuses = ["Pending", "In Progress", "Completed"];
