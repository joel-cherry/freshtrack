import { CATEGORIES, FRESHNESS, FRESHNESS_LABELS, LOCATIONS, SORT_OPTIONS } from '../utils/constants';
import { capitalize } from '../utils/format';

export default function ItemFilters({ search, onSearch, filters, onChange, onReset }) {
  const hasFilters = search || filters.category || filters.location || filters.freshness;

  return (
    <div className="filters" role="search">
      <input
        type="search"
        className="filter-search"
        placeholder="Search items…"
        aria-label="Search items"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />
      <select aria-label="Freshness" value={filters.freshness} onChange={(e) => onChange('freshness', e.target.value)}>
        <option value="">Any freshness</option>
        {FRESHNESS.map((f) => <option key={f} value={f}>{FRESHNESS_LABELS[f]}</option>)}
      </select>
      <select aria-label="Category" value={filters.category} onChange={(e) => onChange('category', e.target.value)}>
        <option value="">All categories</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{capitalize(c)}</option>)}
      </select>
      <select aria-label="Location" value={filters.location} onChange={(e) => onChange('location', e.target.value)}>
        <option value="">All locations</option>
        {LOCATIONS.map((l) => <option key={l} value={l}>{capitalize(l)}</option>)}
      </select>
      <select aria-label="Sort" value={filters.sort} onChange={(e) => onChange('sort', e.target.value)}>
        {SORT_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
      </select>
      {hasFilters && (
        <button type="button" className="btn btn-sm btn-ghost" onClick={onReset}>Clear filters</button>
      )}
    </div>
  );
}
