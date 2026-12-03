import cron from "node-cron";
import { prisma } from "../lib/prisma.js";

export async function processDueRecurringExpenses() {
  const now = new Date();
  const due = await prisma.recurringExpense.findMany({
    where: { isActive: true, nextRunAt: { lte: now }, OR: [{ endAt: null }, { endAt: { gte: now } }] },
    orderBy: { nextRunAt: "asc" },
    take: 100,
  });
  for (const item of due) {
    try {
      await prisma.$transaction(async (tx) => {
        const next = new Date(item.nextRunAt);
        if (item.frequency === "DAILY") next.setDate(next.getDate() + 1);
        if (item.frequency === "WEEKLY") next.setDate(next.getDate() + 7);
        if (item.frequency === "MONTHLY") {
          const day = next.getDate(); next.setDate(1); next.setMonth(next.getMonth() + 1);
          next.setDate(Math.min(day, new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()));
        }
        if (item.frequency === "YEARLY") next.setFullYear(next.getFullYear() + 1);
        const claimed = await tx.recurringExpense.updateMany({
          where: { id: item.id, isActive: true, nextRunAt: item.nextRunAt },
          data: { lastRunAt: now, nextRunAt: next, ...(item.endAt && next > item.endAt ? { isActive: false } : {}) },
        });
        if (claimed.count !== 1) return;
        await tx.expense.create({
          data: { userId: item.userId, title: item.title, category: item.category, amount: item.amount, currency: item.currency, description: item.description, date: now, recurringId: item.id },
        });
        await tx.notification.create({
          data: { userId: item.userId, type: "RECURRING_CREATED", title: "Recurring expense added", message: `${item.title} was automatically added to your expenses.` },
        });
      });
    } catch (error) {
      console.error("Recurring expense processing failed:", item.id, error);
    }
  }
}

export function startRecurringScheduler() {
  cron.schedule("* * * * *", () => {
    void processDueRecurringExpenses();
  });
}
