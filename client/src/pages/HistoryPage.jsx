import { useState } from 'react';
import { itemsApi } from '../api/items';
import { useAsync } from '../hooks/useAsync';
import { useItemActions } from '../hooks/useItemActions';
import ItemCard from '../components/ItemCard';
import Pagination from '../components/Pagination';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';

const TABS = [
  { value: 'closed', label: 'All' },
  { value: 'consumed', label: 'Used' },
  { value: 'discarded', label: 'Thrown away' },
];

export default function HistoryPage() {
  const [status, setStatus] = useState('closed');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAsync(
    () => itemsApi.list({ status, sort: 'newest', page, limit: 12 }),
    [status, page]
  );
  const actions = useItemActions(reload);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>History</h1>
          <p className="muted">Items you've used or thrown away. Restore anything marked by mistake.</p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={status === t.value}
            className={`tab ${status === t.value ? 'active' : ''}`}
            onClick={() => {
              setStatus(t.value);
              setPage(1);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <ErrorMessage error={error} onRetry={reload} />
      {loading && !data ? (
        <Spinner />
      ) : data?.items.length === 0 ? (
        <EmptyState title="Nothing here yet">When you mark items as used or thrown away they'll show up here.</EmptyState>
      ) : (
        data && (
          <>
            <div className={`item-grid ${loading ? 'is-refreshing' : ''}`}>
              {data.items.map((item) => (
                <ItemCard key={item.id} item={item} onRestore={actions.restore} onDelete={actions.requestDelete} />
              ))}
            </div>
            <Pagination {...data.pagination} onChange={setPage} />
          </>
        )
      )}
      {actions.deleteDialog}
    </div>
  );
}
