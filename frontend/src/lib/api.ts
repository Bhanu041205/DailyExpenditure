const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}/api${path}`, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.message || body.error || `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  me: () => request<User>("/me"),
  expenses: (filters = "") => request<ExpensePage>(`/expenses${filters}`),
  createExpense: (body: ExpenseInput) => request<Expense>("/expenses", { method: "POST", body: JSON.stringify(body) }),
  updateExpense: (id: string, body: Partial<ExpenseInput>) => request<Expense>(`/expenses/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteExpense: (id: string) => request<void>(`/expenses/${id}`, { method: "DELETE" }),
  overview: () => request<Overview>("/analytics/overview"),
  summary: (period: string) => request<SummaryItem[]>(`/analytics/summary/${period}`),
  budgets: () => request<Budget[]>("/budgets"),
  createBudget: (body: BudgetInput) => request<Budget>("/budgets", { method: "POST", body: JSON.stringify(body) }),
  deleteBudget: (id: string) => request<void>(`/budgets/${id}`, { method: "DELETE" }),
  recurring: () => request<Recurring[]>("/recurring"),
  createRecurring: (body: RecurringInput) => request<Recurring>("/recurring", { method: "POST", body: JSON.stringify(body) }),
  runRecurring: (id: string) => request<Expense>(`/recurring/${id}/run`, { method: "POST" }),
  deleteRecurring: (id: string) => request<void>(`/recurring/${id}`, { method: "DELETE" }),
  notifications: () => request<Notification[]>("/notifications"),
  readNotification: (id: string) => request<Notification>(`/notifications/${id}/read`, { method: "PATCH" }),
  insights: () => request<{ monthSpent: number; notes: string[] }>("/insights", { method: "POST" }),
};

export type User = { id: string; name: string; email: string; image?: string | null };
export type Expense = { id: string; title: string; category: string; amount: string | number; currency: string; description?: string | null; date: string };
export type ExpenseInput = { title: string; category: string; amount: number; currency: string; description?: string; date: string };
export type ExpensePage = { items: Expense[]; total: number; page: number; limit: number; pages: number };
export type Overview = { totalSpent: number; totalTransactions: number; monthSpent: number; monthTransactions: number; monthChange: number; categoryBreakdown: {category:string;total:number;count:number}[]; dailyTrend: {date:string;total:number}[] };
export type SummaryItem = { _id: string; total: number; count: number };
export type Budget = { id:string;name:string;category:string|null;amount:string|number;period:string;spent:number;percent:number;alertAt:number };
export type BudgetInput = { name:string;category:string|null;amount:number;period:"WEEKLY"|"MONTHLY"|"YEARLY";startDate:string;alertAt:number };
export type Recurring = { id:string;title:string;category:string;amount:string|number;currency:string;frequency:string;nextRunAt:string;isActive:boolean };
export type RecurringInput = { title:string;category:string;amount:number;currency:string;frequency:"DAILY"|"WEEKLY"|"MONTHLY"|"YEARLY";nextRunAt:string };
export type Notification = {id:string;title:string;message:string;readAt:string|null;createdAt:string};
