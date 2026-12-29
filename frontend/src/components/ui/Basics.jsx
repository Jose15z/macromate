import Icon from "../Icon";

/* Small presentational building blocks shared by every page. */

export function PageHeader({ title, subtitle, actions, children }) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
      {children}
    </header>
  );
}

export function EmptyState({ icon = "utensils", title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden="true">
        <Icon name={icon} size={22} />
      </div>
      {title && <h3>{title}</h3>}
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Segmented({ options, value, onChange, block = false, label }) {
  return (
    <div className={`segmented${block ? " block" : ""}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.icon && <Icon name={o.icon} size={16} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ErrorBox({ message, onRetry, retryLabel }) {
  return (
    <div className="alert danger" role="alert">
      <Icon name="alert" size={18} />
      <span className="grow">{message}</span>
      {onRetry && (
        <button type="button" className="btn sm" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export function MacroInline({ protein, carbs, fat }) {
  const f = (n) => (n == null ? "—" : (Math.round(n * 10) / 10).toLocaleString());
  return (
    <span className="macro-inline">
      <span>
        <span className="dot c-protein" aria-hidden="true" />P {f(protein)}
      </span>
      <span>
        <span className="dot c-carbs" aria-hidden="true" />C {f(carbs)}
      </span>
      <span>
        <span className="dot c-fat" aria-hidden="true" />F {f(fat)}
      </span>
    </span>
  );
}
