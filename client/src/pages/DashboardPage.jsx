import { Link } from 'react-router';
import { itemsApi } from '../api/items';
import { useAsync } from '../hooks/useAsync';
import { useItemActions } from '../hooks/useItemActions';
import { useAuth } from '../context/AuthContext';
import ItemCard from '../components/ItemCard';
import Spinner from '../components/Spinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import { capitalize } from '../utils/format';

function StatTile({ label, value, tone, to }) {
  const content = (
    <>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </>
  );
  return to ? (
    <Link to={to} className={`stat-tile stat-${tone}`}>{content}</Link>
  ) : (
    <div className={`stat-tile stat-${tone}`}>{content}</div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: stats, error, loading, reload } = useAsync(() => itemsApi.stats(), []);
  const actions = useItemActions(reload);

  if (loading && !stats) return <Spinner />;
  if (error && !stats) return <ErrorMessage error={error} onRetry={reload} />;

  const { active, byCategory, last30Days, useSoon } = stats;
  const maxCategory = Math.max(1, ...byCategory.map((c) => c.count));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Hi, {user.name.split(' ')[0]}</h1>
          <p className="muted">Here's what's happening in your kitchen.</p>
        </div>
        <Link to="/pantry?add=1" className="btn btn-primary">+ Add item</Link>
      </div>

      <section className="stats-grid" aria-label="Pantry summary">
        <StatTile label="Items in stock" value={active.total} tone="neutral" to="/pantry" />
        <StatTile label="Use within 3 days" value={active.expiring} tone="warn" to="/pantry?freshness=expiring" />
        <StatTile label="Expired" value={active.expired} tone="danger" to="/pantry?freshness=expired" />
        <StatTile
          label="Waste rate (30 days)"
          value={last30Days.wasteRate === null ? '—' : `${last30Days.wasteRate}%`}
          tone={last30Days.wasteRate === null || last30Days.wasteRate <= 20 ? 'good' : 'warn'}
        />
      </section>

      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-header">
            <h2>Use these first</h2>
            <Link to="/pantry" className="muted-link">See all →</Link>
          </div>
          {useSoon.length === 0 ? (
            <EmptyState title={active.total ? 'Nothing urgent' : 'Your pantry is empty'}>
              {active.total
                ? 'Nothing expires in the next 3 days. Nice work.'
                : 'Add a few items to start tracking expiry dates.'}
            </EmptyState>
          ) : (
            <div className="item-list">
              {useSoon.map((item) => (
                <ItemCard key={item.id} item={item} onConsume={actions.consume} onDiscard={actions.discard} />
              ))}
            </div>
          )}
        </section>

        <aside className="side-column">
          <section className="panel">
            <h2>Last 30 days</h2>
            <dl className="outcomes">
              <div><dt>Used</dt><dd className="text-good">{last30Days.consumed}</dd></div>
              <div><dt>Thrown away</dt><dd className="text-danger">{last30Days.discarded}</dd></div>
            </dl>
            <p className="muted small">
              Mark items as <em>used</em> or <em>thrown away</em> when they leave your kitchen to track your waste rate.
            </p>
          </section>

          <section className="panel">
            <h2>By category</h2>
            {byCategory.length === 0 ? (
              <p className="muted">No items yet.</p>
            ) : (
              <ul className="bars">
                {byCategory.map(({ category, count }) => (
                  <li key={category}>
                    <Link to={`/pantry?category=${category}`} className="bar-label">{capitalize(category)}</Link>
                    <span className="bar-track"><span className="bar-fill" style={{ width: `${(count / maxCategory) * 100}%` }} /></span>
                    <span className="bar-count">{count}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
      {actions.deleteDialog}
    </div>
  );
}
