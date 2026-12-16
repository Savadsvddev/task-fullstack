import { colors } from "../../constants/avatars.js";
import { initials } from "../../utils/format.js";
export default function Avatar({ name, id = 0, small = false }) {
  return (
    <span
      className={`avatar ${small ? "small" : ""}`}
      style={{ background: colors[id % colors.length] }}
    >
      {initials(name)}
    </span>
  );
}
