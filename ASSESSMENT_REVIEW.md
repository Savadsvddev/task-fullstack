# Review against the supplied assessment PDF

This review maps the current source to the five-page Employee & Task Management System brief. It records implementation and automated test coverage; it is not a claim that every browser/device combination has been manually tested.

## Required functionality

| PDF section | Result | Evidence |
| --- | --- | --- |
| 1. React + Node/Express + MySQL | Implemented | `frontend/package.json`, `backend/package.json`, `backend/src/db.js`, `backend/schema.sql`. SQLite is an explicit preview/test option only. |
| 2.A. Email/password login, hashing, JWT, current user, logout | Implemented | Auth controller/middleware, protected `/api/auth/me`, frontend API client/AuthContext. Token/logout limits are documented in README. |
| 2.A and 6. Backend role enforcement | Implemented and tested | Active database user/role is loaded after JWT verification. Employee admin-endpoint requests and forged/missing tokens are rejected. |
| 2.B. Employee create/view/edit/deactivate | Implemented and tested | Employee routes/controllers and employee form/directory. Unique email, department/phone/status, search and SQL pagination are included. Deletion uses permitted deactivation. |
| 2.C. Admin task CRUD and assignment | Implemented and tested | Task routes/controllers/forms, active-assignee checks, SQL search/filter/pagination, priorities and statuses. |
| 2.C and 6. Employees see/update only their own tasks | Implemented and tested | Ownership checks use authenticated employee identity. Cross-employee reads/status/comments and reassignment attempts are rejected. |
| 2.C and 5. Authorized task comments | API and schema implemented; UI gap | The earlier requested conversation removal removed comment controls from both roles. The brief requires this screen capability, so strict frontend compliance remains incomplete. Existing comment data/API is retained. |
| 3. Relational model, constraints, indexes and transactions | Implemented | Four-table MySQL schema with InnoDB, primary/foreign keys, checks and indexes. Related writes use transactions and bound SQL values. |
| 4. Suggested API endpoints and server validation | Implemented and tested | All suggested core endpoints are documented in `backend/API.md`, plus task detail/comment and status-only employee endpoints. Password hashes/stack traces are not returned. |
| 5. Login/dashboard/employees/tasks/My Tasks/details | Implemented | Dedicated pages, shared components, frontend routes and guards. Loading, empty, success and error states are provided. |
| 5. Responsive UI and form feedback | Implemented in source | Responsive CSS, native required/type/length validation and API error messages. Automated API checks do not prove every viewport or interaction. |
| 6. Mandatory security/business rules | Covered by the API suite | Missing/forged JWT, wrong task ownership, admin-only endpoints, ignored client role/identity, hashed passwords, duplicate email, inactive assignments, input validation. |
| 8. Submission files and setup documentation | Included | Frontend/backend source, schema.sql, .env.example files with placeholders, README, DATABASE.md, API.md and repository link. |

The brief's suggested model names are adapted consistently: `users.type` implements role and `tasks.employee_id` implements assigned_to. Employee identity/status fields live in the linked user row; profile fields live in `employees`.

## Optional challenges

Implemented: employee soft deactivation, due-date/priority sorting, related-write transactions, disabled duplicate submit controls, and API integration tests. Not implemented: a persistent audit log of task creation/assignment/status changes. The dashboard due-date trend is not an audit log.

## Verification commands

```bat
npm --prefix backend test
npm --prefix backend run test:mysql
npm --prefix frontend run lint
npm --prefix frontend run build
```

The default suite uses in-memory SQLite. The MySQL command checks the submitted SQL on a separate temporary database and removes that database afterward. Existing application data and pending transactions in it are not committed, rolled back, or deleted by the review.

## Conclusion

The source/schema/setup deliverables can be reviewed from this repository. Do not mark the implementation as fully matching every PDF requirement while the required comments UI remains absent. This gap is intentional under the user's earlier instruction; restoring that UI would be needed for strict compliance.
