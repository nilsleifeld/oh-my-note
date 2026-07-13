import { usePwaUpdate } from "../features/app/usePwaUpdate";

export function PwaUpdateButton() {
  const { updateAvailable, update } = usePwaUpdate();

  if (!updateAvailable) return null;

  return (
    <button className="pwa-update-button" type="button" onClick={update}>
      Aktualisieren
    </button>
  );
}
