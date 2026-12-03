import { useT } from "../i18n";
import { formatDate, shiftDate, todayISO } from "../utils";
import Icon from "./Icon";

/* Previous / next day with a native date picker in the middle. */
export default function DateNav({ date, onChange }) {
  const { t } = useT();
  const today = todayISO();
  return (
    <div className="date-nav" role="group" aria-label={t("date.choose")}>
      <button
        type="button"
        className="icon-btn outlined"
        onClick={() => onChange(shiftDate(date, -1))}
        aria-label={t("dash.prevDay")}
      >
        <Icon name="chevronLeft" />
      </button>
      <label className="date-nav-label">
        <Icon name="calendar" size={16} />
        <span>{formatDate(date)}</span>
        <input
          type="date"
          value={date}
          max={today}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          aria-label={t("date.choose")}
        />
      </label>
      <button
        type="button"
        className="icon-btn outlined"
        onClick={() => onChange(shiftDate(date, 1))}
        disabled={date >= today}
        aria-label={t("dash.nextDay")}
      >
        <Icon name="chevronRight" />
      </button>
      {date !== today && (
        <button type="button" className="btn sm ghost" onClick={() => onChange(today)}>
          {t("date.today")}
        </button>
      )}
    </div>
  );
}
