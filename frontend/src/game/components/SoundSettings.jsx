import { useState } from "react";
import { useT } from "../../i18n";
import { play, readSound, saveSound } from "../sound";

export default function SoundSettings() {
  const { t } = useT();
  const [s, setS] = useState(readSound);
  const change = (c) => { setS(saveSound(c)); play("tap"); };
  const row = (key, disabled) => <label className="switch-row" key={key}><span>{t(`snd.${key}`)}</span><input type="checkbox" role="switch" checked={s[key]} disabled={disabled} onChange={(e) => change({ [key]: e.target.checked })} /></label>;
  return (
    <div className="stack-sm">
      {row("on")}{["music", "ambience", "effects"].map((k) => row(k, !s.on))}
      <label className="switch-row"><span>{t("snd.volume")}</span><input type="range" min="0" max="1" step="0.1" value={s.volume} disabled={!s.on} onChange={(e) => change({ volume: Number(e.target.value) })} /></label>
    </div>
  );
}
