import FreshnessBadge from './FreshnessBadge';
import { capitalize, describeExpiry, formatDate, formatQuantity } from '../utils/format';

const LOCATION_ICONS = { fridge: '🧊', freezer: '❄️', pantry: '🥫' };
const STATUS_LABELS = { consumed: 'Used', discarded: 'Thrown away' };

export default function ItemCard({ item, onConsume, onDiscard, onEdit, onDelete, onRestore }) {
  const active = item.status === 'active';

  return (
    <article className={`item-card item-${active ? item.freshness : item.status}`}>
      <div className="item-main">
        <div className="item-title">
          <h3>{item.name}</h3>
          {active ? <FreshnessBadge freshness={item.freshness} /> : <span className={`badge badge-${item.status}`}>{STATUS_LABELS[item.status]}</span>}
        </div>
        <p className="item-meta">
          <span>{formatQuantity(item.quantity, item.unit)}</span>
          <span aria-hidden="true">·</span>
          <span>{capitalize(item.category)}</span>
          <span aria-hidden="true">·</span>
          <span>
            <span aria-hidden="true">{LOCATION_ICONS[item.location]} </span>
            {capitalize(item.location)}
          </span>
        </p>
        <p className="item-expiry">
          {active ? (
            <>
              <strong>{describeExpiry(item.daysUntilExpiry)}</strong>
              <span className="muted"> · {formatDate(item.expiryDate)}</span>
            </>
          ) : (
            <span className="muted">
              {STATUS_LABELS[item.status]} on {formatDate(item.closedAt)}
            </span>
          )}
        </p>
        {item.notes && <p className="item-notes">{item.notes}</p>}
      </div>

      <div className="item-actions">
        {active ? (
          <>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => onConsume(item)}>Used it</button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => onDiscard(item)}>Threw away</button>
            {onEdit && <button type="button" className="btn btn-sm btn-ghost" onClick={() => onEdit(item)}>Edit</button>}
          </>
        ) : (
          onRestore && <button type="button" className="btn btn-sm btn-secondary" onClick={() => onRestore(item)}>Restore</button>
        )}
        {onDelete && (
          <button type="button" className="btn btn-sm btn-ghost btn-danger-text" onClick={() => onDelete(item)} aria-label={`Delete ${item.name}`}>
            Delete
          </button>
        )}
      </div>
    </article>
  );
}
