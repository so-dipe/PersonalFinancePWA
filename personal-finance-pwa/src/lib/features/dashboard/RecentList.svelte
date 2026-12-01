<script>
    import { readable } from "svelte/store";
    import { slide } from "svelte/transition";
    import { useRecentTransactions } from "$lib/domains/transactions";

    let open = true;

    const txns = readable([], (set) => {
        const sub = useRecentTransactions(8).subscribe({ next: set, error: console.error });
        return () => sub.unsubscribe();
    });

    const PALETTE = [
        { bg: 'rgba(47,191,113,0.15)', text: '#1f7a4f' },
        { bg: 'rgba(239,68,68,0.15)', text: '#b91c1c' },
        { bg: 'rgba(245,158,11,0.15)', text: '#d97706' },
        { bg: 'rgba(59,130,196,0.15)', text: '#1d4ed8' },
        { bg: 'rgba(139,92,246,0.15)', text: '#6d28d9' },
        { bg: 'rgba(236,72,153,0.15)', text: '#be185d' },
        { bg: 'rgba(20,184,166,0.15)', text: '#0d9488' },
        { bg: 'rgba(249,115,22,0.15)', text: '#c2410c' },
    ];

    function catColor(name) {
        if (!name) return PALETTE[0];
        let h = 0;
        for (let i = 0; i < name.length; i++) h = (Math.imul(31, h) + name.charCodeAt(i)) | 0;
        return PALETTE[Math.abs(h) % PALETTE.length];
    }

    function catAbbrev(name) {
        if (!name) return '??';
        const words = name.trim().split(/\s+/);
        if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
        return name.slice(0, 2).toUpperCase();
    }

    function txDateLabel(dateStr) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const d = new Date(dateStr + 'T00:00:00');
        d.setHours(0, 0, 0, 0);
        if (d.getTime() === today.getTime()) return 'Today';
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        if (d.getTime() === yesterday.getTime()) return 'Yesterday';
        return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    }

    function fmtAmount(tx) {
        const n = Number(tx.amount).toLocaleString('en-NG', { maximumFractionDigits: 0 });
        return tx.transactionType === 'income' ? `+₦${n}` : `-₦${n}`;
    }

    $: lastTx = $txns?.[0];
    $: lastLabel = lastTx
        ? `${fmtAmount(lastTx)} · ${txDateLabel(lastTx.date)}`
        : '';
</script>

<div class="section card">
    <button class="section-header" on:click={() => open = !open}>
        <span class="section-title">Recent</span>
        <div class="section-meta">
            {#if lastLabel}
                <span class="last-label">{lastLabel}</span>
            {/if}
            <span class="chevron" aria-hidden="true">{open ? '▾' : '▸'}</span>
        </div>
    </button>

    {#if open}
        <div class="section-body" transition:slide={{ duration: 200 }}>
            {#if $txns.length === 0}
                <p class="empty">No transactions yet. Add one above.</p>
            {:else}
                <div class="tx-list">
                    {#each $txns as tx (tx.id)}
                        {@const col = catColor(tx.category)}
                        <div class="tx-row">
                            <div class="tx-avatar" style="background: {col.bg}; color: {col.text}">
                                {catAbbrev(tx.category)}
                            </div>
                            <div class="tx-info">
                                <span class="tx-desc">{tx.description || '(no description)'}</span>
                                <span class="tx-meta">{tx.category} · {txDateLabel(tx.date)}</span>
                            </div>
                            <span class="tx-amount" class:income={tx.transactionType === 'income'}>
                                {fmtAmount(tx)}
                            </span>
                        </div>
                    {/each}
                </div>
                <a href="/transactions" class="all-link">All transactions →</a>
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

.section-title { font-size: 1rem; font-weight: 700; color: var(--text-main); }
.section-meta { display: flex; align-items: center; gap: var(--space-sm); }

.last-label {
    font-size: 0.72rem;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 180px;
}

.chevron { font-size: 0.85rem; color: var(--text-muted); }

.section-body {
    border-top: 1px solid var(--gray-200);
    padding: var(--space-xs) 0 var(--space-xs);
}

.tx-list { display: flex; flex-direction: column; }

.tx-row {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    padding: 0.6rem clamp(14px, 2vw, 20px);
    transition: background 0.1s;
}

.tx-row:hover { background: var(--bg-hover); }

.tx-avatar {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    font-size: 0.72rem;
    font-weight: 800;
    flex-shrink: 0;
    letter-spacing: 0.03em;
}

.tx-info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
}

.tx-desc {
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--text-main);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.tx-meta {
    font-size: 0.72rem;
    color: var(--text-muted);
}

.tx-amount {
    font-size: 0.88rem;
    font-weight: 700;
    color: var(--red-700);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

.tx-amount.income { color: var(--green-700); }

.all-link {
    display: block;
    text-align: center;
    padding: var(--space-sm);
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--green-700);
    border-top: 1px solid var(--gray-200);
    margin-top: var(--space-xs);
}

.empty {
    font-size: 0.85rem;
    color: var(--text-muted);
    padding: var(--space-sm) clamp(14px, 2vw, 20px);
}
</style>
