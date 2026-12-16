export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const duplicate =
    err.code === "ER_DUP_ENTRY" || /UNIQUE constraint failed/.test(err.message);
  const status = duplicate
    ? 409
    : err.status || (err.type === "entity.parse.failed" ? 400 : 500);
  if (status === 500) console.error("Request failed:", err.code || err.message);
  res.status(status).json({
    message: duplicate
      ? "An employee with this email already exists."
      : status === 500
        ? "Something went wrong. Please try again."
        : err.message,
  });
};
