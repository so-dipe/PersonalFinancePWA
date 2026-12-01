import { liveQuery } from "dexie";
import { readable } from "svelte/store";
import { db } from "$lib/db";
import { getActiveCategories } from "$lib/domains/categories";
import { getTransactionsBetweenDates } from "$lib/domains/transactions";
import { getCurrentBudgetWindow } from "./queries";

function fmtK(n) {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(0) + 'k';
    return Math.round(n).toString();
}

export function useBudgetsWithProgress() {
    return readable([], (set) => {
        const sub = liveQuery(async () => {
            const [budgets, categories] = await Promise.all([
                db.budgets.where('deleted').equals(0).toArray(),
                getActiveCategories()
            ]);

            const catMap = Object.fromEntries(categories.map(c => [c.uuid, c]));

            return Promise.all(budgets.map(async (budget) => {
                const cat = catMap[budget.categoryUuid];
                const { start, end } = getCurrentBudgetWindow(budget.startDate, budget.periodUnit, budget.periodCount);

                const txns = await getTransactionsBetweenDates(start, end);
                const actual = txns
                    .filter(tx => tx.categoryUuid === budget.categoryUuid)
                    .reduce((s, tx) => s + tx.amount, 0);

                const startD = new Date(start);
                const endD = new Date(end);
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                const totalDays = Math.max(1, Math.round((endD - startD) / 86400000));
                const daysElapsed = Math.min(totalDays, Math.max(0, Math.round((today - startD) / 86400000)));
                const daysLeft = Math.max(0, totalDays - daysElapsed);

                const pacePct = daysElapsed / totalDays;
                const pace = budget.amount * pacePct;
                const projected = daysElapsed > 0 ? (actual / daysElapsed) * totalDays : 0;
                const pct = budget.amount > 0 ? Math.min(100, (actual / budget.amount) * 100) : 0;

                let status = 'ON PACE';
                if (actual > budget.amount) status = 'OVER';
                else if (pct >= 98) status = 'DONE';
                else if (projected > budget.amount && actual > pace) status = 'AT RISK';

                let detail = '';
                if (status === 'OVER') detail = `₦${fmtK(actual - budget.amount)} over limit`;
                else if (status === 'AT RISK') detail = `On pace for ₦${fmtK(projected)}`;
                else if (status === 'DONE') detail = 'Fully used';
                else detail = `₦${fmtK(budget.amount - actual)} left · ${daysLeft}d`;

                return {
                    ...budget,
                    categoryName: cat?.name ?? 'Unknown',
                    actual, pace, projected, status, detail,
                    daysLeft, pct, pacePct: Math.min(100, pacePct * 100)
                };
            }));
        }).subscribe({ next: set, error: console.error });
        return () => sub.unsubscribe();
    });
}
