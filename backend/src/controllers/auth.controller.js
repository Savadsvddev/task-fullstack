import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "../db.js";
import { email, fail } from "../utils/validation.js";
import { publicUser } from "../repositories/queries.js";

export const login = async (req, res) => {
  const address = email(req.body.email);
  const password = req.body.password;
  if (
    typeof password !== "string" ||
    password.length < 1 ||
    password.length > 128
  )
    throw fail(400, "Enter your password.");
  const [user] = await query("SELECT * FROM users WHERE email=?", [address]);
  // The dummy comparison keeps missing-account attempts on the password-hashing path.
  const valid = await bcrypt.compare(
    password,
    user?.password_hash ||
      "$2b$12$wU5BTa08GDpYZYByERqAG.h6yg5M2gCa9Y/BkTn6rscHOZUE.gN8i",
  );
  if (!user || !valid || user.status !== "Active")
    throw fail(
      401,
      "Email or password is incorrect, or your account is inactive.",
    );
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: "8h",
    algorithm: "HS256",
    issuer: "worklane",
    audience: "worklane-web",
  });
  const [safe] = await query(`${publicUser} WHERE u.id=?`, [user.id]);
  res.json({ token, user: safe });
};
export const getCurrentUser = (req, res) => res.json(req.user);
export const logout = (req, res) => res.status(204).end();
