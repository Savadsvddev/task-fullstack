export default function Badge({ value }) {
  return (
    <span className={`badge ${value?.toLowerCase().replaceAll(" ", "-")}`}>
      <i />
      {value}
    </span>
  );
}
