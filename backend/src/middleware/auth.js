import jwt from "jsonwebtoken";
import { query } from "../db.js";
import { publicUser } from "../repositories/queries.js";
import { integer, fail } from "../utils/validation.js";
export const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const claims = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "worklane",
      audience: "worklane-web",
    });
    const [user] = await query(
      `${publicUser} WHERE u.id=? AND u.status='Active'`,
      [integer(claims.sub)],
    );
    if (!user) throw new Error("Inactive user");
    req.user = user;
    next();
  } catch {
    next(fail(401, "Your session has expired. Please sign in again."));
  }
};
export const admin = (req, res, next) =>
  req.user.type === "admin"
    ? next()
    : next(fail(403, "Administrator access required."));
