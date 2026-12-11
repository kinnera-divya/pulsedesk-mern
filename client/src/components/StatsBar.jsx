export function StatsBar({ stats, loading }) {
  const openActive =
    (stats?.byStatus?.open || 0) + (stats?.byStatus?.investigating || 0);
  const resolvedTotal =
    (stats?.byStatus?.resolved || 0) + (stats?.byStatus?.closed || 0);

  const cards = [
    {
      label: 'Total Tickets',
      value: loading && !stats ? '—' : stats?.total ?? 0,
      tone: 'neutral',
      hint: 'All recorded items',
    },
    {
      label: 'Active Queue',
      value: loading && !stats ? '—' : openActive,
      tone: 'info',
      hint: `${stats?.byStatus?.investigating || 0} investigating`,
    },
    {
      label: 'Urgent Open',
      value: loading && !stats ? '—' : stats?.openUrgentCount ?? 0,
      tone: (stats?.openUrgentCount || 0) > 0 ? 'danger' : 'neutral',
      hint: 'High & critical active',
    },
    {
      label: 'Resolved / Closed',
      value: loading && !stats ? '—' : resolvedTotal,
      tone: 'success',
      hint:
        stats?.avgResolutionHours !== null && stats?.avgResolutionHours !== undefined
          ? `Avg ${stats.avgResolutionHours}h resolution`
          : 'No resolved timing yet',
    },
  ];

  return (
    <section className="stats-grid" aria-label="Ticket overview metrics">
      {cards.map((card) => (
        <article key={card.label} className={`stat-card stat-card--${card.tone}`}>
          <span className="stat-card__label">{card.label}</span>
          <strong className="stat-card__value">{card.value}</strong>
          <span className="stat-card__hint">{card.hint}</span>
        </article>
      ))}
    </section>
  );
}
