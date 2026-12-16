export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const duplicate =
    err.code === "ER_DUP_ENTRY" || /UNIQUE constraint failed/.test(err.message);
  const locked = [
    "ER_LOCK_WAIT_TIMEOUT",
    "ER_LOCK_DEADLOCK",
    "SQLITE_BUSY",
  ].includes(err.code);
  const status =
    duplicate || locked
      ? 409
      : err.status || (err.type === "entity.parse.failed" ? 400 : 500);
  if (status === 500) console.error("Request failed:", err.code || err.message);
  res.status(status).json({
    message: duplicate
      ? "An employee with this email already exists."
      : locked
        ? "Another database transaction is holding this record. Finish that transaction, then try again."
        : status === 500
          ? "Something went wrong. Please try again."
          : err.message,
  });
};
