import type { GiftItem } from "../data/items";
import { ExternalLink } from "lucide-react";

type Props = {
  item: Pick<GiftItem, "id" | "name" | "quantity" | "brands"> & {
    suggestionUrl?: string | null;
  };
  counts: Record<string, number>;
  checked: boolean;
  group: "diaper" | "gift";
  onChange: () => void;
};

export function GiftCard({ item, counts, checked, group, onChange }: Props) {
  const remaining = Math.max(0, item.quantity - (counts[item.id] ?? 0));
  return (
    <div className="gift-choice">
      <label className="diaper-tile">
        <input
          type="radio"
          name={group}
          required={group === "diaper"}
          checked={checked}
          disabled={!remaining}
          onChange={onChange}
        />
        <strong>{item.name}</strong>
        <small>
          {remaining} {remaining === 1 ? "disponível" : "disponíveis"}
        </small>
        <span>{item.brands.join(" · ")}</span>
      </label>
      {group === "gift" && item.suggestionUrl && (
        <a
          className="gift-suggestion-link"
          href={item.suggestionUrl}
          target="_blank"
          rel="noreferrer"
          aria-label={`Ver sugestão para ${item.name}`}
        >
          <ExternalLink size={13} aria-hidden="true" /> Compre aqui
        </a>
      )}
    </div>
  );
}
