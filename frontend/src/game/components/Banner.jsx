import GameIcon from "../art/GameIcon";

/** The coloured strip that opens every camp screen. */
export default function Banner({ icon, tone = "grass", title, subtitle, children }) {
  return (
    <header className={`banner banner-${tone}`}>
      <span className="banner-icon"><GameIcon name={icon} size={40} /></span>
      <div className="grow"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {children && <div className="banner-side">{children}</div>}
    </header>
  );
}
