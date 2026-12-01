<script>
    import { useDashboardSnapshot } from "$lib/domains/insights/dashboard.queries";

    const data = useDashboardSnapshot();

    function fmt(n) {
        return '₦' + Math.abs(n).toLocaleString('en-NG', { maximumFractionDigits: 0 });
    }

    function fmtShort(n) {
        const abs = Math.abs(n);
        if (abs >= 1_000_000) return '₦' + (abs / 1_000_000).toFixed(1) + 'M';
        if (abs >= 1_000) return '₦' + (abs / 1_000).toFixed(0) + 'k';
        return '₦' + Math.round(abs);
    }

    $: d = $data;
    $: spentPct = d && d.totalIncome > 0 ? Math.min(100, (d.totalExpense / d.totalIncome) * 100) : 0;
    $: savedPct = d && d.totalIncome > 0 ? Math.max(0, 100 - spentPct) : 0;
    $: netSign = !d || d.net >= 0 ? '+' : '-';
    $: verdictClass = !d ? '' : d.verdict === 'On track' ? 'verdict-ok' : d.verdict === 'Overspent' ? 'verdict-bad' : 'verdict-warn';
</script>

<div class="snapshot-card">
    {#if !d}
        <div class="month-label">Loading…</div>
    {:else}
        <div class="snapshot-header">
            <span class="month-label">{d.monthName} · DAY {d.daysElapsed} OF {d.daysInMonth}</span>
            <span class="verdict-badge {verdictClass}">{d.verdict}</span>
        </div>

        <div class="net-label">Net this month</div>
        <div class="net-amount">{netSign}{fmt(d.net)}</div>

        {#if d.insightText}
            <p class="insight-text">{d.insightText}</p>
        {/if}

        {#if d.totalIncome > 0}
            <div class="savings-bar" aria-label="Spending vs savings">
                <div class="bar-segment bar-spent" style="width: {spentPct}%"></div>
                <div class="bar-segment bar-saved" style="width: {savedPct}%"></div>
            </div>

            <div class="stats-row">
                <div class="stat">
                    <span class="stat-dot dot-income"></span>
                    <span class="stat-label">Income</span>
                    <span class="stat-value">{fmtShort(d.totalIncome)}</span>
                </div>
                <div class="stat">
                    <span class="stat-dot dot-spent"></span>
                    <span class="stat-label">Spent</span>
                    <span class="stat-value">{fmtShort(d.totalExpense)}</span>
                </div>
                <div class="stat">
                    <span class="stat-label">Saved</span>
                    <span class="stat-value">{d.savingsRate.toFixed(1)}%</span>
                </div>
            </div>

            <div class="projections">
                <span>₦{Math.round(d.dailyAvg).toLocaleString('en-NG')}/day avg</span>
                <span>Projected {fmtShort(d.projected)}/month</span>
            </div>
        {/if}
    {/if}
</div>

<style>
.snapshot-card {
    background: #0f3d2e;
    color: #ffffff;
    border-radius: var(--radius-lg);
    padding: clamp(16px, 2.5vw, 24px);
    position: relative;
    overflow: hidden;
}

:global([data-theme="dark"]) .snapshot-card {
    background: #071a10;
}

.snapshot-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: var(--space-sm);
    gap: var(--space-sm);
}

.month-label {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    opacity: 0.75;
    text-transform: uppercase;
}

.verdict-badge {
    font-size: 0.72rem;
    font-weight: 700;
    padding: 0.2rem 0.65rem;
    border-radius: 999px;
    white-space: nowrap;
}

.verdict-ok { background: rgba(255,255,255,0.15); color: #a8f5c8; }
.verdict-warn { background: rgba(245,158,11,0.3); color: #fde68a; }
.verdict-bad { background: rgba(239,68,68,0.3); color: #fca5a5; }

.net-label {
    font-size: 0.8rem;
    opacity: 0.65;
    margin-bottom: 0.15rem;
}

.net-amount {
    font-size: clamp(1.9rem, 6vw, 2.6rem);
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.1;
    margin-bottom: var(--space-sm);
    font-family: "Space Grotesk", system-ui, sans-serif;
}

.insight-text {
    font-size: 0.82rem;
    opacity: 0.8;
    margin: 0 0 var(--space-md);
    line-height: 1.45;
}

.savings-bar {
    display: flex;
    height: 6px;
    border-radius: 999px;
    overflow: hidden;
    background: rgba(255,255,255,0.12);
    margin-bottom: var(--space-md);
    gap: 1px;
}

.bar-segment {
    border-radius: 999px;
    transition: width 0.6s ease;
}

.bar-spent { background: #f59e0b; }
.bar-saved { background: #4ade80; }

.stats-row {
    display: flex;
    gap: var(--space-md);
    margin-bottom: var(--space-sm);
    flex-wrap: wrap;
}

.stat {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.8rem;
}

.stat-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
}

.dot-income { background: rgba(255,255,255,0.4); }
.dot-spent { background: #f59e0b; }

.stat-label { opacity: 0.65; }
.stat-value { font-weight: 700; }

.projections {
    display: flex;
    justify-content: space-between;
    font-size: 0.74rem;
    opacity: 0.6;
    flex-wrap: wrap;
    gap: 0.25rem;
}
</style>
