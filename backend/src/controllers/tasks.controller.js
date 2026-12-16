import { query, transaction } from "../db.js";
import {
  text,
  choice,
  integer,
  pageParams,
  fail,
} from "../utils/validation.js";
import { taskSelect, statuses } from "../repositories/queries.js";
async function ownedTask(req, q = query) {
  const [task] = await q(`${taskSelect} WHERE t.id=?`, [
    integer(req.params.id),
  ]);
  if (
    !task ||
    (req.user.type !== "admin" && task.employee_id !== req.user.employee_id)
  )
    throw fail(404, "Task not found.");
  return task;
}
function taskInput(body) {
  const due = text(body.due_date, "Due date", 10, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(due) ||
    Number.isNaN(Date.parse(due)) ||
    new Date(due).toISOString().slice(0, 10) !== due
  )
    throw fail(400, "Enter a valid due date.");
  return {
    title: text(body.title, "Title", 180),
    description: text(body.description || "", "Description", 10000, 0),
    employee_id: integer(body.employee_id, "employee"),
    priority: choice(body.priority, ["Low", "Medium", "High"], "priority"),
    status: choice(body.status || "Pending", statuses, "status"),
    due_date: due,
  };
}
async function activeAssignee(q, id) {
  const [employee] = await q(
    `SELECT e.id FROM employees e JOIN users u ON u.id=e.user_id WHERE e.id=? AND u.status='Active'${process.env.DB_DRIVER === "sqlite" ? "" : " FOR UPDATE"}`,
    [id],
  );
  if (!employee) throw fail(400, "Select an active employee for this task.");
}
export const listTasks = async (req, res) => {
  const { page, limit, search } = pageParams(req);
  let where = " WHERE (t.title LIKE ? OR t.description LIKE ?)";
  const params = [`%${search}%`, `%${search}%`];
  if (req.user.type !== "admin") {
    where += " AND t.employee_id=?";
    params.push(req.user.employee_id || -1);
  }
  if (req.query.status) {
    where += " AND t.status=?";
    params.push(choice(req.query.status, statuses, "status"));
  }
  if (req.query.priority) {
    where += " AND t.priority=?";
    params.push(
      choice(req.query.priority, ["Low", "Medium", "High"], "priority"),
    );
  }
  const [{ total }] = await query(
    `SELECT COUNT(*) AS total FROM tasks t${where}`,
    params,
  );
  const sort = {
    newest: "t.id DESC",
    due: "t.due_date ASC, t.id DESC",
    priority:
      "CASE t.priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END, t.due_date",
  }[req.query.sort || "newest"];
  if (!sort) throw fail(400, "Invalid sort order.");
  const items = await query(
    `${taskSelect}${where} ORDER BY ${sort} LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
    params,
  );
  res.json({ items, total: Number(total), page, limit });
};
export const getTask = async (req, res) => {
  const task = await ownedTask(req);
  const comments = await query(
    "SELECT c.id,c.comment,c.created_at,u.name AS author FROM task_comments c JOIN users u ON u.id=c.user_id WHERE c.task_id=? ORDER BY c.id ASC",
    [task.id],
  );
  res.json({ ...task, comments });
};
export const createTask = async (req, res) => {
  const input = taskInput(req.body);
  const id = await transaction(async (q) => {
    await activeAssignee(q, input.employee_id);
    return (
      await q(
        "INSERT INTO tasks(title,description,employee_id,priority,status,due_date) VALUES(?,?,?,?,?,?)",
        Object.values(input),
      )
    ).insertId;
  });
  const [task] = await query(`${taskSelect} WHERE t.id=?`, [id]);
  res.status(201).json(task);
};
export const updateTask = async (req, res) => {
  const input = taskInput(req.body);
  await transaction(async (q) => {
    const current = await ownedTask(req, q);
    if (current.employee_id !== input.employee_id)
      await activeAssignee(q, input.employee_id);
    await q(
      "UPDATE tasks SET title=?,description=?,employee_id=?,priority=?,status=?,due_date=? WHERE id=?",
      [...Object.values(input), current.id],
    );
  });
  const [task] = await query(`${taskSelect} WHERE t.id=?`, [
    integer(req.params.id),
  ]);
  res.json(task);
};
export const updateTaskStatus = async (req, res) => {
  const status = choice(req.body.status, statuses, "status");
  await transaction(async (q) => {
    const task = await ownedTask(req, q);
    await q("UPDATE tasks SET status=? WHERE id=?", [status, task.id]);
  });
  res.json({ status });
};
export const addTaskComment = async (req, res) => {
  const comment = text(req.body.comment, "Comment", 2000);
  const id = await transaction(async (q) => {
    const task = await ownedTask(req, q);
    return (
      await q(
        "INSERT INTO task_comments(task_id,user_id,comment) VALUES(?,?,?)",
        [task.id, req.user.id, comment],
      )
    ).insertId;
  });
  const [result] = await query(
    "SELECT c.id,c.comment,c.created_at,u.name AS author FROM task_comments c JOIN users u ON u.id=c.user_id WHERE c.id=?",
    [id],
  );
  res.status(201).json(result);
};
export const deleteTask = async (req, res) => {
  const task = await ownedTask(req);
  await query("DELETE FROM tasks WHERE id=?", [task.id]);
  res.status(204).end();
};
