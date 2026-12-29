import Creature from "../art/Creature";
import { useGame } from "../GameContext";

/** Radio row of the player's creatures. */
export default function FriendPicker({ value, onChange, label }) {
  const { state, nameOf } = useGame();
  return (
    <fieldset className="friends"><legend>{label}</legend>
      <div className="friends-row">
        {state.creatures.map((c) => (
          <label key={c.id}><input type="radio" name="friend" value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} />
            <span className="is-still"><Creature form={c.look || c.form} aurora={c.aurora} accessory={c.accessory} size={66} /></span><span>{nameOf(c)}</span></label>
        ))}
      </div>
    </fieldset>
  );
}
