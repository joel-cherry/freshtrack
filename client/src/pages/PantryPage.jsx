import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { itemsApi } from '../api/items';
import { useAsync } from '../hooks/useAsync';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useItemActions } from '../hooks/useItemActions';
import { useToast } from '../context/ToastContext';
import ItemCard from '../components/ItemCard';
import ItemFilters from '../components/ItemFilters';
import ItemForm from '../components/ItemForm';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';

const PAGE_SIZE = 12;
const FILTER_KEYS = ['category', 'location', 'freshness', 'sort'];

export default function PantryPage() {
  // Filters live in the URL so they survive refreshes and work with the back button.
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? '']));
  filters.sort ||= 'expiry';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [search, setSearch] = useState(params.get('q') ?? '');
  const debouncedSearch = useDebouncedValue(search.trim());
  const [editing, setEditing] = useState(params.get('add') ? 'new' : null);
  const toast = useToast();

  const updateParams = useCallback(
    (changes) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
          return next;
        },
        { replace: true }
      ),
    [setParams]
  );

  useEffect(() => {
    if ((params.get('q') ?? '') !== debouncedSearch) updateParams({ q: debouncedSearch, page: '' });
  }, [debouncedSearch, params, updateParams]);

  const query = { q: debouncedSearch, ...filters, page, limit: PAGE_SIZE };
  const { data, error, loading, reload } = useAsync(() => itemsApi.list(query), [JSON.stringify(query)]);
  const actions = useItemActions(reload);

  const closeForm = () => {
    setEditing(null);
    if (params.get('add')) updateParams({ add: '' });
  };

  const saveItem = async (values) => {
    if (editing === 'new') {
      const { item } = await itemsApi.create(values);
      toast.show(`"${item.name}" added.`);
    } else {
      const { item } = await itemsApi.update(editing.id, values);
      toast.show(`"${item.name}" updated.`);
    }
    closeForm();
    reload();
  };

  const resetFilters = () => {
    setSearch('');
    setParams({}, { replace: true });
  };

  const items = data?.items ?? [];
  const isFiltered = Boolean(debouncedSearch || filters.category || filters.location || filters.freshness);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Pantry</h1>
          <p className="muted">Everything you have at home, soonest to expire first.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>+ Add item</button>
      </div>

      <ItemFilters
        search={search}
        onSearch={setSearch}
        filters={filters}
        onChange={(key, value) => updateParams({ [key]: value, page: '' })}
        onReset={resetFilters}
      />

      <ErrorMessage error={error} onRetry={reload} />

      {loading && !data ? (
        <Spinner />
      ) : items.length === 0 && !error ? (
        isFiltered ? (
          <EmptyState title="No matching items" action={<button type="button" className="btn btn-secondary" onClick={resetFilters}>Clear filters</button>}>
            Try a different search or filter.
          </EmptyState>
        ) : (
          <EmptyState title="Your pantry is empty" action={<button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>Add your first item</button>}>
            Add groceries as you put them away and FreshTrack will tell you what to use first.
          </EmptyState>
        )
      ) : (
        <>
          <div className={`item-grid ${loading ? 'is-refreshing' : ''}`}>
            {items.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                onConsume={actions.consume}
                onDiscard={actions.discard}
                onEdit={setEditing}
                onDelete={actions.requestDelete}
              />
            ))}
          </div>
          {data && (
            <Pagination
              page={data.pagination.page}
              pages={data.pagination.pages}
              total={data.pagination.total}
              onChange={(p) => updateParams({ page: p > 1 ? String(p) : '' })}
            />
          )}
        </>
      )}

      {editing && (
        <Modal title={editing === 'new' ? 'Add item' : `Edit ${editing.name}`} onClose={closeForm}>
          <ItemForm item={editing === 'new' ? null : editing} onSubmit={saveItem} onCancel={closeForm} />
        </Modal>
      )}
      {actions.deleteDialog}
    </div>
  );
}
