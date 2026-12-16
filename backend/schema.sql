-- Worklane: MySQL schema for the machine-coding assessment.
-- Import from Command Prompt: mysql -u root -p < schema.sql
-- Contains structure only. Run npm run seed separately to create sample data.
-- Existing tables and records are preserved by CREATE IF NOT EXISTS.

CREATE DATABASE IF NOT EXISTS worklane
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE worklane;

-- Admin and employee credentials, role and account status share one user table.
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  type VARCHAR(20) NOT NULL DEFAULT 'employee',
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_users_type CHECK (type IN ('admin', 'employee')),
  CONSTRAINT chk_users_status CHECK (status IN ('Active', 'Inactive')),
  INDEX idx_users_type_status (type, status)
) ENGINE=InnoDB;

-- Profile details. Name, email, status and creation date come from users.
-- Deactivation preserves the user/profile and their existing task history.
CREATE TABLE IF NOT EXISTS employees (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL UNIQUE,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  department VARCHAR(80) NOT NULL,
  CONSTRAINT fk_employees_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tasks (
  id INT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(180) NOT NULL,
  description TEXT NOT NULL,
  employee_id INT NOT NULL,
  priority VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  due_date DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tasks_employee FOREIGN KEY (employee_id) REFERENCES employees(id),
  CONSTRAINT chk_tasks_priority CHECK (priority IN ('Low', 'Medium', 'High')),
  CONSTRAINT chk_tasks_status CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  INDEX idx_tasks_employee_status (employee_id, status),
  INDEX idx_tasks_due_date (due_date),
  INDEX idx_tasks_status (status)
) ENGINE=InnoDB;

-- Comment API and history are retained. The comments UI is currently disabled.
CREATE TABLE IF NOT EXISTS task_comments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  task_id INT NOT NULL,
  user_id INT NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_comments_task_id (task_id, id)
) ENGINE=InnoDB;
