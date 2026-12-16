import bcrypt from "bcryptjs";
import { query, transaction } from "../db.js";
import {
  text,
  email,
  choice,
  integer,
  pageParams,
  fail,
} from "../utils/validation.js";
import { employeeSelect } from "../repositories/queries.js";
function employeeInput(body, creating = false) {
  const input = {
    name: text(body.name, "Name", 120),
    email: email(body.email),
    phone: text(body.phone || "", "Phone", 40, 0),
    department: text(body.department, "Department", 80),
    status: choice(body.status || "Active", ["Active", "Inactive"], "status"),
  };
  if (creating || body.password)
    input.password = text(body.password, "Password", 128, 10);
  return input;
}
export const listEmployees = async (req, res) => {
  const { page, limit, search } = pageParams(req);
  const params = [`%${search}%`, `%${search}%`];
  let where = " WHERE (u.name LIKE ? OR u.email LIKE ?)";
  if (req.query.status) {
    where += " AND u.status=?";
    params.push(choice(req.query.status, ["Active", "Inactive"], "status"));
  }
  const [{ total }] = await query(
    `SELECT COUNT(*) AS total FROM employees e JOIN users u ON u.id=e.user_id${where}`,
    params,
  );
  const items = await query(
    `${employeeSelect}${where} ORDER BY e.id DESC LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
    params,
  );
  res.json({ items, total: Number(total), page, limit });
};
export const createEmployee = async (req, res) => {
  const input = employeeInput(req.body, true);
  const hash = await bcrypt.hash(input.password, 12);
  const id = await transaction(async (q) => {
    const user = await q(
      "INSERT INTO users(name,email,password_hash,type,status) VALUES(?,?,?,'employee',?)",
      [input.name, input.email, hash, input.status],
    );
    const employee = await q(
      "INSERT INTO employees(user_id,phone,department) VALUES(?,?,?)",
      [user.insertId, input.phone, input.department],
    );
    return employee.insertId;
  });
  const [employee] = await query(`${employeeSelect} WHERE e.id=?`, [id]);
  res.status(201).json(employee);
};
export const updateEmployee = async (req, res) => {
  const id = integer(req.params.id),
    input = employeeInput(req.body);
  const hash = input.password ? await bcrypt.hash(input.password, 12) : null;
  await transaction(async (q) => {
    const [employee] = await q("SELECT user_id FROM employees WHERE id=?", [
      id,
    ]);
    if (!employee) throw fail(404, "Employee not found.");
    await q("UPDATE users SET name=?,email=?,status=? WHERE id=?", [
      input.name,
      input.email,
      input.status,
      employee.user_id,
    ]);
    if (hash)
      await q("UPDATE users SET password_hash=? WHERE id=?", [
        hash,
        employee.user_id,
      ]);
    await q("UPDATE employees SET phone=?,department=? WHERE id=?", [
      input.phone,
      input.department,
      id,
    ]);
  });
  const [employee] = await query(`${employeeSelect} WHERE e.id=?`, [id]);
  res.json(employee);
};
export const deactivateEmployee = async (req, res) => {
  const [employee] = await query("SELECT user_id FROM employees WHERE id=?", [
    integer(req.params.id),
  ]);
  if (!employee) throw fail(404, "Employee not found.");
  await query("UPDATE users SET status='Inactive' WHERE id=?", [
    employee.user_id,
  ]);
  res.status(204).end();
};
export const updateEmployeeStatus = async (req, res) => {
  const id = integer(req.params.id);
  const status = choice(req.body.status, ["Active", "Inactive"], "status");
  // A status-only update never hashes a password or rewrites profile fields.
  // A consistent read avoids taking a shared lock on profile rows in an UPDATE subquery.
  const [account] = await query("SELECT user_id FROM employees WHERE id=?", [
    id,
  ]);
  if (!account) throw fail(404, "Employee not found.");
  await query("UPDATE users SET status=? WHERE id=?", [
    status,
    account.user_id,
  ]);
  const [employee] = await query(`${employeeSelect} WHERE e.id=?`, [id]);
  if (!employee) throw fail(404, "Employee not found.");
  res.json(employee);
};
