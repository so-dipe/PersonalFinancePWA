<script>
    import { onMount } from 'svelte';
    import { get } from 'svelte/store';
    import { runSync } from '$lib/sync/runSync';
    import { useSetting } from '$lib/domains/settings';
    import QuickAddForm from '$lib/features/dashboard/QuickAddForm.svelte';
    import MonthlySnapshot from '$lib/features/dashboard/MonthlySnapshot.svelte';
    import MoMComparison from '$lib/features/dashboard/MoMComparison.svelte';
    import BudgetGrid from '$lib/features/dashboard/BudgetGrid.svelte';
    import RecentList from '$lib/features/dashboard/RecentList.svelte';

    const syncSetting = useSetting('sync');

    onMount(async () => {
        try {
            const sync = get(syncSetting);
            if (!sync?.enabled || !sync?.autoSync) return;
            await runSync();
        } catch (err) {
            console.error('Bootstrap sync failed:', err);
        }
    });
</script>

<div class="page">
    <QuickAddForm />
    <MonthlySnapshot />
    <MoMComparison />
    <BudgetGrid />
    <RecentList />
</div>

<style>
.page {
    display: flex;
    flex-direction: column;
    gap: var(--space-md);
    max-width: 720px;
    margin: 0 auto;
    padding-bottom: 80px;
}
</style>
