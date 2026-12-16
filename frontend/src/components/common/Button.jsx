import Icon from "./Icon.jsx";
export default function Button({
  children,
  icon,
  variant = "primary",
  ...props
}) {
  return (
    <button className={`button ${variant}`} {...props}>
      {icon && <Icon name={icon} size={17} />} {children}
    </button>
  );
}
