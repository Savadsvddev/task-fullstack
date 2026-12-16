import Brand from "./Brand.jsx";
export default function PageLoading() {
  return (
    <div className="app-loading">
      <Brand />
      <span className="spinner" />
      Opening your workspace…
    </div>
  );
}
