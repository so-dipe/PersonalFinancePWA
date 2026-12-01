<script>
    import { readable } from "svelte/store";
    import { useCategories } from "$lib/domains/categories";
    import { addTransaction, getFrequentTransactions } from "$lib/domains/transactions";
    import { getDefaultTransactionForm } from "$lib/utils";
    import { notify } from "$lib/stores/notification.store";
    import { errorToNotification } from "$lib/stores/notification.mapper";
    import { runMicroSync } from "$lib/sync/runSync";
    import ImportTransactionFromEmail from "$lib/features/import/ImportTransactionFromEmail.svelte";
    import ImportTransactionFromCSV from "$lib/features/import/ImportTransactionFromCSV.svelte";

    const categories = useCategories();

    const quickActions = readable([], (set) => {
        const sub = getFrequentTransactions(10).subscribe({ next: set, error: console.error });
        return () => sub.unsubscribe();
    });

    let form = getDefaultTransactionForm();
    let submitting = false;
    let showImport = false;

    $: filteredCategories = form.transactionType
        ? ($categories?.filter(c => c.transactionType === form.transactionType) ?? [])
        : [];

    $: dateLabel = (() => {
        const today = new Date().toISOString().slice(0, 10);
        const d = new Date(form.date + 'T00:00:00');
        if (form.date === today) return `Today · ${d.getDate()}/${d.getMonth() + 1}`;
        return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear().toString().slice(2)}`;
    })();

    function setType(type) {
        form.transactionType = type;
        const stillValid = filteredCategories.some(c => c.uuid === form.categoryUuid);
        if (!stillValid) form.categoryUuid = "";
    }

    function toggleCategory(uuid) {
        form.categoryUuid = form.categoryUuid === uuid ? "" : uuid;
    }

    function prefillForm(data) {
        if (data.transactionType) form.transactionType = data.transactionType.toLowerCase();
        if (data.description !== undefined) form.description = data.description;
        if (data.categoryUuid) form.categoryUuid = data.categoryUuid;
        if (data.amount) form.amount = data.amount;
    }

    async function submit() {
        if (!form.amount || !form.categoryUuid) {
            notify({ type: "warning", message: "Amount and category are required" });
            return;
        }
        submitting = true;
        try {
            await addTransaction(form);
            form = getDefaultTransactionForm();
            notify({ type: "success", message: "Transaction saved" });
        } catch (e) {
            console.error(e);
            notify(errorToNotification(e));
        } finally {
            submitting = false;
        }
        runMicroSync("transactions");
    }
</script>

<section class="add-card card">
    <div class="form-top">
        <div class="type-tabs">
            <button
                class="type-tab"
                class:active={form.transactionType === 'expense'}
                on:click={() => setType('expense')}
            >Expense</button>
            <button
                class="type-tab"
                class:active={form.transactionType === 'income'}
                on:click={() => setType('income')}
            >Income</button>
        </div>
        <label class="date-chip" aria-label="Transaction date">
            <span class="date-label">{dateLabel}</span>
            <input class="date-input" type="date" bind:value={form.date}>
        </label>
    </div>

    <div class="form-middle">
        <div class="amount-wrapper">
            <span class="currency-sign">₦</span>
            <input
                class="amount-input"
                type="number"
                placeholder="0"
                step="0.01"
                min="0"
                bind:value={form.amount}
                inputmode="decimal"
            >
        </div>
        <input
            class="desc-input"
            type="text"
            placeholder="What was it for?"
            bind:value={form.description}
        >
    </div>

    <div class="chip-row">
        <div class="chips-scroll">
            {#each filteredCategories as cat (cat.uuid)}
                <button
                    class="cat-chip"
                    class:selected={form.categoryUuid === cat.uuid}
                    on:click={() => toggleCategory(cat.uuid)}
                >{cat.name}</button>
            {/each}
            {#if filteredCategories.length === 0}
                <span class="chips-hint">Pick Expense or Income above</span>
            {/if}
        </div>
        <button
            class="add-btn button-primary"
            on:click={submit}
            disabled={submitting || !form.amount || !form.categoryUuid}
        >{submitting ? '…' : 'Add'}</button>
    </div>

    {#if $quickActions.length > 0}
        <div class="qa-section">
            <span class="qa-label">Repeat</span>
            <div class="qa-scroll">
                {#each $quickActions as qa (qa.description + qa.categoryUuid)}
                    <button class="qa-chip" on:click={() => prefillForm(qa)}>
                        <span class="qa-name">{qa.description}</span>
                        <span class="qa-cat">{qa.category}</span>
                    </button>
                {/each}
            </div>
        </div>
    {/if}

    <div class="import-row">
        <button class="import-toggle" on:click={() => showImport = !showImport}>
            {showImport ? 'Hide import' : 'Import from Email / CSV'}
        </button>
    </div>

    {#if showImport}
        <div class="import-panels">
            <ImportTransactionFromEmail />
            <ImportTransactionFromCSV />
        </div>
    {/if}
</section>

<style>
.add-card {
    padding: var(--space-md);
}

.form-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-md);
    gap: var(--space-sm);
}

.type-tabs {
    display: flex;
    background: var(--surface-2);
    border: 1px solid var(--gray-200);
    border-radius: 999px;
    padding: 2px;
    gap: 2px;
}

.type-tab {
    all: unset;
    padding: 0.3rem 0.9rem;
    border-radius: 999px;
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    color: var(--text-muted);
    transition: background 0.15s, color 0.15s, box-shadow 0.15s;
}

.type-tab.active {
    background: var(--bg-card);
    color: var(--text-main);
    box-shadow: var(--shadow-sm);
}

.date-chip {
    display: inline-flex;
    align-items: center;
    padding: 0.3rem 0.75rem;
    border: 1px solid var(--gray-200);
    border-radius: 999px;
    font-size: 0.8rem;
    color: var(--text-muted);
    background: var(--surface-2);
    cursor: pointer;
    position: relative;
    overflow: hidden;
    white-space: nowrap;
}

.date-input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
    width: 100%;
    padding: 0;
    border: none;
    background: none;
}

.form-middle {
    display: grid;
    grid-template-columns: 1fr 1.5fr;
    gap: var(--space-sm);
    margin-bottom: var(--space-sm);
}

.amount-wrapper {
    display: flex;
    align-items: center;
    border: 1px solid var(--gray-200);
    border-radius: var(--radius-md);
    background: var(--surface-1);
    overflow: hidden;
    transition: border-color 0.2s, box-shadow 0.2s;
}

.amount-wrapper:focus-within {
    border-color: var(--green-700);
    box-shadow: 0 0 0 3px var(--green-100);
}

.currency-sign {
    padding: 0 0.4rem 0 0.75rem;
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--text-main);
    pointer-events: none;
    line-height: 1;
}

.amount-input {
    flex: 1;
    border: none;
    background: transparent;
    padding: 0.75rem 0.5rem 0.75rem 0;
    font-size: 1.3rem;
    font-weight: 700;
    color: var(--text-main);
    min-width: 0;
    outline: none;
    box-shadow: none;
}

.desc-input {
    width: 100%;
    font-size: 0.95rem;
}

.chip-row {
    display: flex;
    align-items: center;
    gap: var(--space-sm);
    margin-bottom: var(--space-sm);
}

.chips-scroll {
    display: flex;
    gap: 0.4rem;
    overflow-x: auto;
    flex: 1;
    padding-bottom: 2px;
    scrollbar-width: none;
    min-width: 0;
}

.chips-scroll::-webkit-scrollbar { display: none; }

.cat-chip {
    all: unset;
    padding: 0.4rem 0.75rem;
    border-radius: 999px;
    font-size: 0.82rem;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    border: 1px solid var(--gray-200);
    background: var(--surface-2);
    color: var(--text-main);
    transition: background 0.15s, border-color 0.15s, color 0.15s;
    flex-shrink: 0;
}

.cat-chip.selected {
    background: var(--green-500);
    border-color: var(--green-500);
    color: white;
}

.chips-hint {
    font-size: 0.8rem;
    color: var(--text-muted);
    white-space: nowrap;
    padding: 0.4rem 0;
}

.add-btn {
    flex-shrink: 0;
    padding: 0.5rem 1.1rem;
    font-size: 0.9rem;
    border-radius: var(--radius-md);
}

.qa-section {
    display: flex;
    align-items: flex-start;
    gap: var(--space-sm);
    padding-top: var(--space-sm);
    border-top: 1px solid var(--gray-200);
    margin-bottom: var(--space-xs);
}

.qa-label {
    font-size: 0.72rem;
    font-weight: 700;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    white-space: nowrap;
    padding-top: 0.45rem;
}

.qa-scroll {
    display: flex;
    gap: 0.5rem;
    overflow-x: auto;
    scrollbar-width: none;
    padding-bottom: 2px;
    flex: 1;
    min-width: 0;
}

.qa-scroll::-webkit-scrollbar { display: none; }

.qa-chip {
    all: unset;
    display: flex;
    flex-direction: column;
    padding: 0.4rem 0.65rem;
    border: 1px solid var(--gray-200);
    border-radius: var(--radius-sm);
    background: var(--surface-2);
    cursor: pointer;
    flex-shrink: 0;
    min-width: 90px;
    max-width: 140px;
    transition: background 0.15s, border-color 0.15s;
}

.qa-chip:hover, .qa-chip:active {
    background: var(--green-100);
    border-color: var(--green-500);
}

.qa-name {
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--text-main);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.qa-cat {
    font-size: 0.72rem;
    color: var(--text-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.import-row {
    padding-top: var(--space-sm);
}

.import-toggle {
    all: unset;
    font-size: 0.8rem;
    color: var(--green-700);
    cursor: pointer;
    text-decoration: underline;
}

.import-panels {
    display: flex;
    gap: var(--space-sm);
    padding-top: var(--space-sm);
    flex-wrap: wrap;
}

@media (max-width: 480px) {
    .form-middle {
        grid-template-columns: 1fr;
    }
}
</style>
