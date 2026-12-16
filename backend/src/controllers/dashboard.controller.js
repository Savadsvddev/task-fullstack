import { query } from "../db.js";

export const getDashboard = async (req, res) => {
  const [employees] = await query(
    "SELECT COUNT(*) AS total,SUM(CASE WHEN status='Active' THEN 1 ELSE 0 END) AS active FROM users WHERE type='employee'",
  );
  const summary = await query(
    "SELECT status,COUNT(*) AS count FROM tasks GROUP BY status",
  );
  const activity = await query(
    "SELECT c.id,c.comment,c.created_at,u.name AS author,t.title,t.id AS task_id FROM task_comments c JOIN users u ON u.id=c.user_id JOIN tasks t ON t.id=c.task_id ORDER BY c.id DESC LIMIT 5",
  );
  const trend = await query(
    "SELECT due_date,status,COUNT(*) AS count FROM tasks GROUP BY due_date,status ORDER BY due_date",
  );
  res.json({ employees, summary, activity, trend });
};
