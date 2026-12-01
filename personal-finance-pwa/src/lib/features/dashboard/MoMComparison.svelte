<script>
    import { slide } from "svelte/transition";
    import { useMoMComparison } from "$lib/domains/insights/dashboard.queries";

    let open = true;
    const data = useMoMComparison();

    function fmtDelta(n) {
        const abs = Math.abs(n);
        const sign = n >= 0 ? '+' : '-';
        if (abs >= 1_000_000) return sign + '₦' + (abs / 1_000_000).toFixed(1) + 'M';
        if (abs >= 1_000) return sign + '₦' + (abs / 1_000).toFixed(0) + 'k';
        return sign + '₦' + Math.round(abs);
    }

    function fmtAmt(n) {
        if (n >= 1_000_000) return '₦' + (n / 1_000_000).toFixed(1) + 'M';
        if (n >= 1_000) return '₦' + (n / 1_000).toFixed(0) + 'k';
        return '₦' + Math.round(n);
    }

    $: d = $data;
    $: headerDelta = d?.totalDeltaPct != null
        ? `${d.totalDelta >= 0 ? '+' : ''}${d.totalDeltaPct.toFixed(1)}%`
        : null;
</script>

<div class="section card">
    <button class="section-header" on:click={() => open = !open}>
        <span class="section-title">
            {#if d}
                {d.thisMonthName} vs {d.lastMonthName}
            {:else}
                Month vs Month
            {/if}
        </span>
        <div class="section-meta">
            {#if headerDelta}
                <span class="delta-pill" class:up={d.totalDelta > 0} class:down={d.totalDelta < 0}>
                    {headerDelta}
                </span>
            {/if}
            <span class="chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
        </div>
    </button>

    {#if open}
        <div class="section-body" transition:slide={{ duration: 200 }}>
            {#if !d || d.rows.length === 0}
                <p class="empty">No transactions to compare yet.</p>
            {:else}
                <div class="legend">
                    <span class="leg this">{d.thisMonthName} (day 1–{d.dayOfMonth})</span>
                    <span class="leg last">{d.lastMonthName} (day 1–{d.dayOfMonth})</span>
                </div>

                <div class="rows">
                    {#each d.rows as row (row.categoryUuid)}
                        <div class="row">
                            <div class="row-top">
                                <span class="cat-name">{row.category?.name}</span>
                                <span class="cat-this">{fmtAmt(row.thisMonth)}</span>
                                {#if row.delta !== 0}
                                    <span class="delta-badge" class:pos={row.delta > 0} class:neg={row.delta < 0}>
                                        {fmtDelta(row.delta)}{row.deltaPct != null ? ` · ${row.deltaPct >= 0 ? '+' : ''}${row.deltaPct.toFixed(0)}%` : ''}
                                    </span>
                                {:else}
                                    <span class="delta-badge neutral">—</span>
                                {/if}
                            </div>
                            <div class="bars">
                                <div class="bar-track">
                                    <div class="bar-this" style="width: {(row.thisMonth / d.maxAmt) * 100}%"></div>
                                </div>
                                <div class="bar-track">
                                    <div class="bar-last" style="width: {(row.lastMonth / d.maxAmt) * 100}%"></div>
                                </div>
                            </div>
                        </div>
                    {/each}
                </div>

                {#if d.insight}
                    <p class="insight">{d.insight}</p>
                {/if}
            {/if}
        </div>
    {/if}
</div>

<style>
.section { padding: 0; overflow: hidden; }

.section-header {
    all: unset;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: var(--space-md) clamp(14px, 2vw, 20px);
    cursor: pointer;
    width: 100%;
    box-sizing: border-box;
}

.section-title {
    font-size: 1rem;
    font-weight: 700;
    color: var(--text-main);
}

.section-meta {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
}

.delta-pill {
    font-size: 0.75rem;
    font-weight: 700;
    padding: 0.2rem 0.5rem;
    border-radius: 999px;
}

.delta-pill.up { background: var(--red-100); color: var(--red-700); }
.delta-pill.down { background: var(--green-100); color: var(--green-700); }

.chevron { font-size: 0.85rem; color: var(--text-muted); }

.section-body {
    padding: 0 clamp(14px, 2vw, 20px) var(--space-md);
    border-top: 1px solid var(--gray-200);
}

.legend {
    display: flex;
    gap: var(--space-md);
    font-size: 0.72rem;
    padding-top: var(--space-sm);
    margin-bottom: var(--space-md);
    flex-wrap: wrap;
}

.leg.this { color: var(--green-700); font-weight: 600; }
.leg.last { color: var(--text-muted); }

.rows {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.row { display: flex; flex-direction: column; gap: 0.3rem; }

.row-top {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-width: 0;
}

.cat-name {
    font-weight: 600;
    font-size: 0.88rem;
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.cat-this {
    font-size: 0.85rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.delta-badge {
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.1rem 0.4rem;
    border-radius: 999px;
    white-space: nowrap;
    flex-shrink: 0;
}

.delta-badge.pos { background: var(--red-100); color: var(--red-700); }
.delta-badge.neg { background: var(--green-100); color: var(--green-700); }
.delta-badge.neutral { background: var(--surface-2); color: var(--text-muted); }

.bars {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.bar-track {
    height: 4px;
    background: var(--gray-200);
    border-radius: 999px;
    overflow: hidden;
}

.bar-this, .bar-last {
    height: 100%;
    border-radius: 999px;
    min-width: 2px;
    transition: width 0.4s ease;
}

.bar-this { background: var(--green-500); }
.bar-last { background: var(--gray-400); opacity: 0.5; }

.insight {
    margin: var(--space-md) 0 0;
    padding: var(--space-sm) var(--space-md);
    background: var(--surface-2);
    border-radius: var(--radius-sm);
    font-size: 0.82rem;
    color: var(--text-muted);
    border-left: 3px solid var(--green-500);
}

.empty {
    font-size: 0.85rem;
    color: var(--text-muted);
    padding-top: var(--space-sm);
}
</style>
