"use client";

import { useEffect, useMemo, useState } from "react";
import { ApiMissingNotice } from "@/components/ApiMissingNotice";
import { CategoryDonut } from "@/components/CategoryDonut";
import { MonthNav } from "@/components/MonthNav";
import { PersonSelect } from "@/components/PersonSelect";
import { SummaryCards } from "@/components/SummaryCards";
import { TransactionForm } from "@/components/TransactionForm";
import { TransactionList } from "@/components/TransactionList";
import { monthOfDate, type MonthKey } from "@/lib/date";
import { ALL_PEOPLE, matchesPerson, type PersonFilter } from "@/lib/member-totals";
import { monthTotals } from "@/lib/month-totals";
import { viewAfterAdd } from "@/lib/month-view";
import type { TransactionInput } from "@/lib/schema";
import type { Member, Transaction } from "@/lib/types";

function fetchMonth(month: MonthKey): Promise<Transaction[] | null> {
  if (typeof window === "undefined" || !window.api) {
    return Promise.resolve(null);
  }
  return window.api.transactions.list(month);
}

type Props = {
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  currency: string;
  /** Todos los miembros del hogar (activos y archivados). */
  members: Member[];
};

export function MonthView({ month, onMonthChange, currency, members }: Props) {
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [apiMissing, setApiMissing] = useState(false);
  const [person, setPerson] = useState<PersonFilter>(ALL_PEOPLE);
  const [editing, setEditing] = useState<Transaction | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchMonth(month).then((list) => {
      if (cancelled) return;
      if (list === null) setApiMissing(true);
      else setTransactions(list);
    });

    return () => {
      cancelled = true;
    };
  }, [month]);

  // Con un filtro de persona, todo lo que se muestra (cifras, gráfico y lista) se acota a esa persona.
  const visible = useMemo(
    () => (transactions ?? []).filter((t) => matchesPerson(t, person)),
    [transactions, person],
  );

  const { income, expenses, savings, balance } = useMemo(() => monthTotals(visible), [visible]);

  // Muestra el mes al que pertenece una fecha ("YYYY-MM-DD" -> "YYYY-MM").
  function showMonthOf(date: string) {
    const target = monthOfDate(date);
    if (target !== month) onMonthChange(target);
  }

  async function handleAdd(input: TransactionInput) {
    await window.api.transactions.create(input);
    await showSaved(input);
  }

  async function handleUpdate(input: TransactionInput) {
    if (!editing) return;
    await window.api.transactions.update({ ...input, id: editing.id });
    setEditing(null);
    await showSaved(input);
  }

  // Se pasa al mes del movimiento guardado y se quita el filtro de persona si lo ocultaría.
  async function showSaved(input: TransactionInput) {
    const next = viewAfterAdd(input, { month, person });
    if (next.person !== person) setPerson(next.person);
    if (next.month !== month) {
      // El movimiento cae en otro mes: el efecto recarga la lista de ese mes.
      onMonthChange(next.month);
      return;
    }
    const list = await fetchMonth(month);
    if (list) setTransactions(list);
  }

  async function handleDelete(id: number) {
    await window.api.transactions.delete(id);
    if (editing?.id === id) setEditing(null);
    const list = await fetchMonth(month);
    if (list) setTransactions(list);
  }

  async function handleToggleExcluded(id: number, excluded: boolean) {
    await window.api.transactions.setExcluded(id, excluded);
    const list = await fetchMonth(month);
    if (list) setTransactions(list);
  }

  return (
    <div className="flex flex-col gap-6">
      <MonthNav month={month} onChange={onMonthChange} />

      {apiMissing ? (
        <ApiMissingNotice />
      ) : transactions === null ? (
        <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">Cargando…</p>
      ) : (
        <>
          {members.length > 0 && (
            <label className="flex items-center justify-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
              Persona
              <PersonSelect
                value={person}
                onChange={setPerson}
                members={members}
                className={person !== ALL_PEOPLE ? "border-zinc-900 dark:border-zinc-300" : ""}
              />
            </label>
          )}

          <SummaryCards
            income={income}
            expenses={expenses}
            savings={savings}
            balance={balance}
            currency={currency}
          />

          {editing && (
            <TransactionForm
              key={editing.id}
              initial={editing}
              onSubmit={handleUpdate}
              onCancel={() => setEditing(null)}
              members={members.filter((m) => !m.archived)}
            />
          )}
          {/* Oculto (no desmontado) mientras se edita, para no perder un alta a medio escribir. */}
          <div hidden={editing !== null}>
            <TransactionForm
              onSubmit={handleAdd}
              onDateChange={showMonthOf}
              members={members.filter((m) => !m.archived)}
            />
          </div>

          <CategoryDonut transactions={visible} currency={currency} />

          <TransactionList
            transactions={visible}
            currency={currency}
            members={members}
            emptyMessage={
              person !== ALL_PEOPLE && transactions.length > 0
                ? "Esta persona no tiene movimientos este mes."
                : undefined
            }
            onDelete={handleDelete}
            onToggleExcluded={handleToggleExcluded}
            onEdit={setEditing}
          />
        </>
      )}
    </div>
  );
}
