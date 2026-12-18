import { FRESHNESS_LABELS } from '../utils/constants';

export default function FreshnessBadge({ freshness }) {
  return <span className={`badge badge-${freshness}`}>{FRESHNESS_LABELS[freshness] ?? freshness}</span>;
}
