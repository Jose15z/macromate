import { useT } from "../i18n";

/* Household measures ("1 cup · about 158 g") that fill in the grams. */
export default function PortionChips({ portions, grams, onPick }) {
  const { t } = useT();
  if (!portions?.length) return null;
  return (
    <div className="chip-row" role="group" aria-label={t("local.portions")}>
      {portions.map((p) => (
        <button key={p.unit} type="button" className={`chip${Number(grams) === p.grams ? " active" : ""}`} aria-pressed={Number(grams) === p.grams} onClick={() => onPick(p.grams)}>
          {p.unit.startsWith("half") ? t(`unit.${p.unit}`) + ` · ${p.grams} g` : t("local.portion", { unit: t(`unit.${p.unit}`), g: p.grams })}
        </button>
      ))}
    </div>
  );
}
