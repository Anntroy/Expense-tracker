import { formatCurrency } from "@/lib/format";
import type { Member, Transaction } from "@/lib/types";

// Ingreso suma (+), gasto resta (-) y ahorro es dinero apartado: sin signo, y con su propia
// etiqueta junto a la categoría para que no dependa solo del color.
const AMOUNT_STYLE: Record<Transaction["type"], { sign: string; color: string }> = {
  income: { sign: "+", color: "text-emerald-600 dark:text-emerald-400" },
  expense: { sign: "-", color: "text-red-600 dark:text-red-400" },
  saving: { sign: "", color: "text-sky-600 dark:text-sky-400" },
};

type Props = {
  transactions: Transaction[];
  currency: string;
  /** Todos los miembros (también archivados) para mostrar el nombre de quién pagó. */
  members?: Member[];
  /** Texto cuando no hay movimientos que mostrar. */
  emptyMessage?: string;
  onDelete: (id: number) => void;
  onToggleExcluded: (id: number, excluded: boolean) => void;
  onEdit: (transaction: Transaction) => void;
};

export function TransactionList({ transactions, currency, members = [], emptyMessage = "Todavía no registraste ningún movimiento este mes.", onDelete, onToggleExcluded, onEdit }: Props) {
  const memberNames = new Map(members.map((m) => [m.id, m.name]));

  if (transactions.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
      {transactions.map((t) => (
        <li
          key={t.id}
          className={`flex items-center justify-between gap-4 px-5 py-3 ${t.excluded ? "opacity-50" : ""}`}
        >
          <div>
            <p className="flex items-center gap-2 text-sm font-medium text-zinc-900 dark:text-zinc-50">
              {t.category}
              {t.type === "saving" && (
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-normal text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                  Ahorro
                </span>
              )}
              {t.memberId !== null && memberNames.has(t.memberId) && (
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-normal text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                  {memberNames.get(t.memberId)}
                </span>
              )}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {t.date}
              {t.description && ` · ${t.description}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`text-sm font-semibold ${t.excluded ? "line-through " : ""}${AMOUNT_STYLE[t.type].color}`}
            >
              {AMOUNT_STYLE[t.type].sign}
              {formatCurrency(t.amount, currency)}
            </span>
            <button
              type="button"
              onClick={() => onEdit(t)}
              aria-label="Editar movimiento"
              title="Editar"
              className="text-zinc-400 transition-colors hover:text-zinc-900 dark:hover:text-zinc-50"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onToggleExcluded(t.id, !t.excluded)}
              aria-label={t.excluded ? "Activar movimiento" : "Desactivar movimiento"}
              aria-pressed={t.excluded}
              title={t.excluded ? "Desactivado: no cuenta en el recuento. Click para activar" : "Desactivar: no contar en el recuento"}
              className="text-zinc-400 transition-colors hover:text-zinc-900 dark:hover:text-zinc-50"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                {t.excluded ? (
                  <>
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <path d="M1 1l22 22" />
                  </>
                ) : (
                  <>
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </>
                )}
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onDelete(t.id)}
              aria-label="Borrar movimiento"
              title="Borrar"
              className="text-zinc-400 transition-colors hover:text-red-600 dark:hover:text-red-400"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="M3 6h18" />
                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
              </svg>
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
