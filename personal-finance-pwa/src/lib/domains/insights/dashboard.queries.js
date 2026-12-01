import { liveQuery } from "dexie";
import { readable } from "svelte/store";
import { getActiveCategories } from "$lib/domains/categories";
import { getTransactionsBetweenDates } from "$lib/domains/transactions";
import { indexByUuid } from "./agg/helpers";

function fmtK(n) {
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(0) + 'k';
    return Math.round(n).toString();
}

function prevMonthName(today) {
    return new Date(today.getFullYear(), today.getMonth() - 1, 1)
        .toLocaleString('default', { month: 'long' });
}

function lastMonthBounds(today) {
    const year = today.getFullYear();
    const month = today.getMonth();
    const dayOfMonth = today.getDate();

    const lmDate = new Date(year, month - 1, 1);
    const lmYear = lmDate.getFullYear();
    const lmMonth = lmDate.getMonth() + 1;
    const daysInLM = new Date(lmYear, lmMonth, 0).getDate();
    const lastDay = Math.min(dayOfMonth, daysInLM);

    const start = `${lmYear}-${String(lmMonth).padStart(2, '0')}-01`;
    const end = `${lmYear}-${String(lmMonth).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    return { start, end };
}

export function useDashboardSnapshot() {
    return readable(null, (set) => {
        const sub = liveQuery(async () => {
            const today = new Date();
            const year = today.getFullYear();
            const month = today.getMonth();
            const daysElapsed = today.getDate();
            const daysInMonth = new Date(year, month + 1, 0).getDate();

            const startOfMonth = `${year}-${String(month + 1).padStart(2, '0')}-01`;
            const todayStr = today.toISOString().slice(0, 10);

            const lm = lastMonthBounds(today);

            const [txns, lastTxns, categories] = await Promise.all([
                getTransactionsBetweenDates(startOfMonth, todayStr),
                getTransactionsBetweenDates(lm.start, lm.end),
                getActiveCategories()
            ]);

            const catMap = indexByUuid(categories);

            let totalIncome = 0, totalExpense = 0;
            for (const tx of txns) {
                if (catMap[tx.categoryUuid]?.transactionType === 'income') totalIncome += tx.amount;
                else totalExpense += tx.amount;
            }

            let lastExpense = 0;
            for (const tx of lastTxns) {
                if (catMap[tx.categoryUuid]?.transactionType !== 'income') lastExpense += tx.amount;
            }

            const net = totalIncome - totalExpense;
            const savingsRate = totalIncome > 0 ? (net / totalIncome) * 100 : 0;
            const dailyAvg = daysElapsed > 0 ? totalExpense / daysElapsed : 0;
            const projected = dailyAvg * daysInMonth;
            const spendDelta = totalExpense - lastExpense;
            const spendDeltaPct = lastExpense > 0 ? (spendDelta / lastExpense) * 100 : null;

            let verdict = 'On track';
            if (totalIncome === 0) {
                verdict = totalExpense > 0 ? 'No income logged' : 'Add transactions';
            } else if (totalExpense > totalIncome) {
                verdict = 'Overspent';
            } else if (projected > totalIncome * 0.85) {
                verdict = 'Watch spending';
            }

            let insightText = '';
            if (totalIncome > 0 && totalExpense > 0) {
                const pct = savingsRate;
                const word = pct > 50 ? 'more than half' : pct > 33 ? 'a third' : pct > 25 ? 'a quarter' : `${pct.toFixed(0)}%`;
                insightText = `You're saving ${word} of your income.`;
                if (spendDeltaPct !== null && Math.abs(spendDeltaPct) > 1) {
                    const dir = spendDelta > 0 ? 'ahead of' : 'below';
                    insightText += ` Spending is ${Math.abs(spendDeltaPct).toFixed(1)}% ${dir} ${prevMonthName(today)}.`;
                }
            }

            const monthName = today.toLocaleString('default', { month: 'long' }).toUpperCase();

            return {
                totalIncome, totalExpense, net, savingsRate,
                dailyAvg, projected,
                daysElapsed, daysInMonth, monthName,
                spendDeltaPct, verdict, insightText
            };
        }).subscribe({ next: set, error: console.error });
        return () => sub.unsubscribe();
    });
}

export function useMoMComparison() {
    return readable(null, (set) => {
        const sub = liveQuery(async () => {
            const today = new Date();
            const year = today.getFullYear();
            const month = today.getMonth();
            const dayOfMonth = today.getDate();

            const thisStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
            const thisEnd = today.toISOString().slice(0, 10);

            const lm = lastMonthBounds(today);

            const thisMonthName = today.toLocaleString('default', { month: 'short' });
            const lastMonthName = new Date(year, month - 1, 1).toLocaleString('default', { month: 'short' });

            const [thisTxns, lastTxns, categories] = await Promise.all([
                getTransactionsBetweenDates(thisStart, thisEnd),
                getTransactionsBetweenDates(lm.start, lm.end),
                getActiveCategories()
            ]);

            const catMap = indexByUuid(categories);
            const thisMap = {}, lastMap = {};

            for (const tx of thisTxns) thisMap[tx.categoryUuid] = (thisMap[tx.categoryUuid] || 0) + tx.amount;
            for (const tx of lastTxns) lastMap[tx.categoryUuid] = (lastMap[tx.categoryUuid] || 0) + tx.amount;

            const allUuids = new Set([...Object.keys(thisMap), ...Object.keys(lastMap)]);

            const rows = [...allUuids]
                .map(uuid => {
                    const thisAmt = thisMap[uuid] || 0;
                    const lastAmt = lastMap[uuid] || 0;
                    const delta = thisAmt - lastAmt;
                    const deltaPct = lastAmt > 0 ? (delta / lastAmt) * 100 : null;
                    return { categoryUuid: uuid, category: catMap[uuid], thisMonth: thisAmt, lastMonth: lastAmt, delta, deltaPct };
                })
                .filter(r => r.category)
                .filter(r => r.thisMonth > 0 || r.lastMonth > 0)
                .sort((a, b) => b.thisMonth - a.thisMonth);

            const totalThisMonth = rows.reduce((s, r) => s + r.thisMonth, 0);
            const totalLastMonth = rows.reduce((s, r) => s + r.lastMonth, 0);
            const totalDelta = totalThisMonth - totalLastMonth;
            const totalDeltaPct = totalLastMonth > 0 ? (totalDelta / totalLastMonth) * 100 : null;
            const maxAmt = Math.max(...rows.map(r => Math.max(r.thisMonth, r.lastMonth)), 1);

            const expRows = rows.filter(r => r.category?.transactionType !== 'income');
            const topRiser = expRows.length ? [...expRows].sort((a, b) => b.delta - a.delta)[0] : null;
            const topFaller = expRows.length ? [...expRows].sort((a, b) => a.delta - b.delta)[0] : null;

            let insight = null;
            if (topRiser?.delta > 0 && topFaller?.delta < 0) {
                insight = `${topRiser.category.name} rose most (+${topRiser.deltaPct?.toFixed(0)}%). ${topFaller.category.name} is down ₦${fmtK(Math.abs(topFaller.delta))}.`;
            } else if (topRiser?.delta > 0) {
                insight = `${topRiser.category.name} rose the most this month (+${topRiser.deltaPct?.toFixed(0)}%).`;
            }

            return { rows, totalThisMonth, totalLastMonth, totalDelta, totalDeltaPct, maxAmt, insight, thisMonthName, lastMonthName, dayOfMonth };
        }).subscribe({ next: set, error: console.error });
        return () => sub.unsubscribe();
    });
}
