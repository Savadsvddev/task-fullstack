CREATE DATABASE IF NOT EXISTS worklane CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE worklane;
CREATE TABLE IF NOT EXISTS users (
 id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(120) NOT NULL, email VARCHAR(190) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL, type VARCHAR(20) NOT NULL DEFAULT 'employee',
 status VARCHAR(20) NOT NULL DEFAULT 'Active', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 CHECK (type IN ('admin','employee')), CHECK (status IN ('Active','Inactive'))
);
CREATE TABLE IF NOT EXISTS employees (
 id INT PRIMARY KEY AUTO_INCREMENT, user_id INT NOT NULL UNIQUE, phone VARCHAR(40) NOT NULL DEFAULT '',
 department VARCHAR(80) NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS tasks (
 id INT PRIMARY KEY AUTO_INCREMENT, title VARCHAR(180) NOT NULL, description TEXT NOT NULL,
 employee_id INT NOT NULL, priority VARCHAR(20) NOT NULL, status VARCHAR(20) NOT NULL DEFAULT 'Pending',
 due_date DATE NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (employee_id) REFERENCES employees(id),
 CHECK (priority IN ('Low','Medium','High')), CHECK (status IN ('Pending','In Progress','Completed')),
 INDEX idx_tasks_employee_status(employee_id,status), INDEX idx_tasks_due_date(due_date), INDEX idx_tasks_status(status)
);
CREATE TABLE IF NOT EXISTS task_comments (
 id INT PRIMARY KEY AUTO_INCREMENT, task_id INT NOT NULL, user_id INT NOT NULL, comment TEXT NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE, FOREIGN KEY(user_id) REFERENCES users(id)
);
