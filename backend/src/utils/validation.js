export const fail = (status, message) =>
  Object.assign(new Error(message), { status });
export const text = (value, name, max, min = 1) => {
  if (
    typeof value !== "string" ||
    value.trim().length < min ||
    value.trim().length > max
  )
    throw fail(400, `${name} must be ${min}-${max} characters.`);
  return value.trim();
};
export const choice = (value, options, name) => {
  if (!options.includes(value)) throw fail(400, `Invalid ${name}.`);
  return value;
};
export const email = (value) => {
  const v = text(value, "Email", 190).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
    throw fail(400, "Enter a valid email.");
  return v;
};
export const integer = (value, name = "ID") => {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 1) throw fail(400, `Invalid ${name}.`);
  return n;
};
export function pageParams(req) {
  return {
    page: integer(req.query.page || 1, "page"),
    limit: Math.min(integer(req.query.limit || 8, "limit"), 100),
    search:
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 180)
        : "",
  };
}
