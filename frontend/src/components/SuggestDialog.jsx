import { useEffect, useState } from "react";
import * as api from "../api";
import { guessMealByHour } from "../hooks";
import { useT } from "../i18n";
import Loading from "./Loading";
import { MacroInline } from "./ui/Basics";
import Modal from "./ui/Modal";
import ModalCancel from "./ui/ModalCancel";

/* AI meal ideas that fit what is left of today's targets. */
export default function SuggestDialog({ date, onClose }) {
  const { t, lang } = useT();
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .suggestMeals(date, guessMealByHour(), lang)
      .then((data) => alive && setResult(data))
      .catch((err) => alive && setError(err.data?.code ? t("limit.ideas", { hours: err.data.hours }) : err.message));
    return () => {
      alive = false;
    };
  }, [date, lang, t]);

  return (
    <Modal
      title={t("suggest.title")}
      subtitle={t("suggest.subtitle")}
      onClose={onClose}
      actions={
        <ModalCancel className="btn">{t("common.close")}</ModalCancel>
      }
    >
      {error && <p className="error">{error}</p>}
      {!result && !error && <Loading label={t("suggest.loading")} />}
      {result?.message && <p className="muted small">{result.message}</p>}
      {result?.suggestions?.length > 0 && (
        <ul className="suggestions">
          {result.suggestions.map((s, i) => (
            <li key={i} className="suggestion">
              <div className="row-between">
                <span className="suggestion-name">{s.name}</span>
                <span className="strong num kcal-info">≈{Math.round(s.kcal)} kcal</span>
              </div>
              <p className="muted small">{s.description}</p>
              <MacroInline protein={s.protein_g} carbs={s.carbs_g} fat={s.fat_g} />
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
