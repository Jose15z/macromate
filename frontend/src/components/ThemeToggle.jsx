import { useT } from "../i18n";
import { useTheme } from "../theme";
import Icon from "./Icon";

/* One-tap light/dark switch (the full Light/Dark/System choice is in Settings). */
export default function ThemeToggle({ className = "icon-btn" }) {
  const { t } = useT();
  const { resolved, toggle } = useTheme();
  const next = resolved === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      className={className}
      onClick={toggle}
      aria-label={t(next === "dark" ? "theme.toDark" : "theme.toLight")}
      title={t(next === "dark" ? "theme.toDark" : "theme.toLight")}
    >
      <Icon name={resolved === "dark" ? "sun" : "moon"} size={18} />
    </button>
  );
}
