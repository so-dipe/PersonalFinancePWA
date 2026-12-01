<script>
    import { slide } from "svelte/transition";
    import { useBudgetsWithProgress } from "$lib/domains/budgets/progress";

    let open = true;
    const budgets = useBudgetsWithProgress();

    $: overCount = $budgets?.filter(b => b.status === 'OVER').length ?? 0;
    $: atRiskCount = $budgets?.filter(b => b.status === 'AT RISK').length ?? 0;
    $: summary = overCount > 0 || atRiskCount > 0
        ? [overCount > 0 && `${overCount} over`, atRiskCount > 0 && `${atRiskCount} at risk`].filter(Boolean).join(' · ')
        : 'All on pace';

    function statusClass(s) {
        if (s === 'OVER') return 'status-over';
        if (s === 'AT RISK') return 'status-risk';
        if (s === 'DONE') return 'status-done';
        return 'status-ok';
    }

    function barColor(s) {
        if (s === 'OVER') return 'var(--red-500)';
        if (s === 'AT RISK') return 'var(--amber-500)';
        return 'var(--green-500)';
    }

    function fmtShort(n) {
        if (n >= 1_000_000) return '₦' + (n / 1_000_000).toFixed(1) + 'M';
        if (n >= 1_000) return '₦' + (n / 1_000).toFixed(0) + 'k';
        return '₦' + Math.round(n);
    }
</script>

<div class="section card">
    <button class="section-header" on:click={() => open = !open}>
        <span class="section-title">Budgets</span>
        <div class="section-meta">
            <span class="summary-label" class:has-issues={overCount > 0 || atRiskCount > 0}>{summary}</span>
            <span class="chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
        </div>
    </button>

    {#if open}
        <div class="section-body" transition:slide={{ duration: 200 }}>
            {#if !$budgets || $budgets.length === 0}
                <p class="empty">No budgets set. <a href="/budgets">Add budgets</a> to track spending limits.</p>
            {:else}
                <div class="budget-grid">
                    {#each $budgets as b (b.uuid)}
                        <div class="budget-card">
                            <div class="budget-top">
                                <span class="budget-cat">{b.categoryName}</span>
                                <span class="status-badge {statusClass(b.status)}">{b.status}</span>
                            </div>
                            <div class="budget-amounts">
                                {fmtShort(b.actual)} / {fmtShort(b.amount)}
                            </div>
                            <div class="progress-track" role="progressbar" aria-valuenow={b.pct} aria-valuemax={100}>
                                <div class="progress-fill" style="width: {b.pct}%; background: {barColor(b.status)}"></div>
                                <div class="pace-marker" style="left: {b.pacePct}%" title="Pace today"></div>
                            </div>
                            <div class="budget-detail">{b.detail}</div>
                        </div>
                    {/each}
                </div>
                <p class="pace-note">│ marker = where you'd be on an even daily pace</p>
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

.section-meta { display: flex; align-items: center; gap: var(--space-sm); }

.summary-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--text-muted);
}

.summary-label.has-issues { color: var(--red-700); }

.chevron { font-size: 0.85rem; color: var(--text-muted); }

.section-body {
    padding: 0 clamp(14px, 2vw, 20px) var(--space-md);
    border-top: 1px solid var(--gray-200);
    padding-top: var(--space-md);
}

.budget-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-sm);
}

@media (max-width: 380px) {
    .budget-grid { grid-template-columns: 1fr; }
}

.budget-card {
    background: var(--surface-2);
    border: 1px solid var(--gray-200);
    border-radius: var(--radius-md);
    padding: var(--space-sm) clamp(10px, 2vw, 14px);
}

.budget-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.2rem;
    gap: 0.25rem;
}

.budget-cat {
    font-weight: 700;
    font-size: 0.85rem;
    color: var(--text-main);
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.status-badge {
    font-size: 0.62rem;
    font-weight: 800;
    letter-spacing: 0.04em;
    padding: 0.1rem 0.4rem;
    border-radius: 999px;
    flex-shrink: 0;
}

.status-over { background: var(--red-100); color: var(--red-700); }
.status-risk { background: var(--amber-100); color: var(--amber-700); }
.status-ok { background: var(--green-100); color: var(--green-700); }
.status-done { background: var(--surface-2); color: var(--text-muted); border: 1px solid var(--gray-200); }

.budget-amounts {
    font-size: 0.8rem;
    color: var(--text-muted);
    margin-bottom: 0.4rem;
    font-variant-numeric: tabular-nums;
}

.progress-track {
    position: relative;
    height: 5px;
    background: var(--gray-200);
    border-radius: 999px;
    overflow: visible;
    margin-bottom: 0.4rem;
}

.progress-fill {
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    border-radius: 999px;
    transition: width 0.4s ease;
    min-width: 0;
}

.pace-marker {
    position: absolute;
    top: -2px;
    width: 2px;
    height: 9px;
    background: var(--gray-900);
    border-radius: 1px;
    transform: translateX(-50%);
    pointer-events: none;
}

:global([data-theme="dark"]) .pace-marker {
    background: rgba(255,255,255,0.5);
}

.budget-detail {
    font-size: 0.74rem;
    color: var(--text-muted);
}

.pace-note {
    font-size: 0.72rem;
    color: var(--text-muted);
    margin-top: var(--space-sm);
    margin-bottom: 0;
}

.empty {
    font-size: 0.85rem;
    color: var(--text-muted);
}
</style>
