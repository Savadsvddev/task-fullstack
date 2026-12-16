import { prettyDate } from "../../utils/format.js";
export default function Trend({ trend, range }) {
  const count = range === "week" ? 7 : 14;
  const days = Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (count - 1 - i));
    return d.toISOString().slice(0, 10);
  });
  const values = days.map((d) =>
    trend
      .filter((t) => t.due_date.slice(0, 10) === d)
      .reduce((a, t) => a + Number(t.count), 0),
  );
  const done = days.map((d) =>
    trend
      .filter((t) => t.due_date.slice(0, 10) === d && t.status === "Completed")
      .reduce((a, t) => a + Number(t.count), 0),
  );
  const max = Math.max(4, ...values),
    points = (vals) =>
      vals
        .map(
          (v, i) => `${42 + (i * 498) / (count - 1)},${178 - (v / max) * 145}`,
        )
        .join(" ");
  return (
    <svg
      className="trend-chart"
      viewBox="0 0 560 217"
      role="img"
      aria-label="Total tasks and completed tasks by due date"
    >
      <defs>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3c8c78" stopOpacity=".16" />
          <stop offset="1" stopColor="#3c8c78" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((n) => (
        <g key={n}>
          <line
            x1="42"
            y1={178 - n * 36.25}
            x2="540"
            y2={178 - n * 36.25}
            stroke="#e9eeec"
            strokeDasharray="3 4"
          />
          <text
            x="21"
            y={182 - n * 36.25}
            fontSize="10"
            fill="#929b98"
            textAnchor="middle"
          >
            {Math.round((n * max) / 4)}
          </text>
        </g>
      ))}
      <polygon points={`42,178 ${points(values)} 540,178`} fill="url(#area)" />
      <polyline
        points={points(values)}
        stroke="#428772"
        strokeWidth="2.5"
        fill="none"
        strokeLinejoin="round"
      />
      <polyline
        points={points(done)}
        stroke="#e9a080"
        strokeWidth="2"
        strokeDasharray="5 5"
        fill="none"
        strokeLinejoin="round"
      />
      {days.map((d, i) => (
        <g key={d}>
          <circle
            cx={42 + (i * 498) / (count - 1)}
            cy={178 - (values[i] / max) * 145}
            r="3.2"
            fill="#fff"
            stroke="#428772"
            strokeWidth="2"
          >
            <title>
              {prettyDate(d)}: {values[i]} tasks, {done[i]} completed
            </title>
          </circle>
          {(count === 7 || i % 2 === 0) && (
            <text
              x={42 + (i * 498) / (count - 1)}
              y="206"
              fontSize="10"
              fill="#8b9591"
              textAnchor="middle"
            >
              {count === 7
                ? new Date(d + "T12:00:00").toLocaleDateString("en-US", {
                    weekday: "short",
                  })
                : prettyDate(d)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
