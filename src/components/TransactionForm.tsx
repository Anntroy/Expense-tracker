"use client";

import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import { suggestedCategories } from "@/lib/categories";
import { errorMessage } from "@/lib/error-message";
import { resolveMemberChoice } from "@/lib/member-totals";
import { TransactionInputSchema, type TransactionInput } from "@/lib/schema";
import type { Member, Transaction, TransactionType } from "@/lib/types";

type Props = {
  /** Se llama con los datos ya validados; el padre decide si es un alta o una edición. */
  onSubmit: (input: TransactionInput) => void | Promise<void>;
  /** Movimiento a editar: rellena el formulario y cambia el botón a "Guardar". */
  initial?: Transaction;
  /** Solo en edición: muestra un botón "Cancelar" que lo llama. */
  onCancel?: () => void;
  /** Se llama al elegir una fecha completa, para que la vista pueda mostrar el mes correspondiente. */
  onDateChange?: (date: string) => void;
  /** Miembros que se pueden elegir (activos). Sin miembros, el campo "Quién" no aparece. */
  members?: Member[];
};

const TYPE_OPTIONS: { value: TransactionType; label: string; active: string }[] = [
  { value: "income", label: "Ingreso", active: "bg-emerald-600 text-white" },
  { value: "expense", label: "Gasto", active: "bg-red-600 text-white" },
  { value: "saving", label: "Ahorro", active: "bg-sky-600 text-white" },
];

const todayISO = () => new Date().toISOString().slice(0, 10);

function fetchCategories(type: TransactionType): Promise<string[]> {
  if (typeof window === "undefined" || !window.api) return Promise.resolve([]);
  return window.api.transactions.categories(type);
}

export function TransactionForm({ onSubmit, initial, onCancel, onDateChange, members = [] }: Props) {
  const editing = initial !== undefined;
  const [type, setType] = useState<TransactionType>(initial?.type ?? "expense");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [date, setDate] = useState(initial?.date ?? todayISO());
  // `null` = todavía no se eligió: se propone el primer miembro. "" = "Sin asignar" elegido a mano.
  const [chosenMember, setChosenMember] = useState<string | null>(
    initial ? (initial.memberId === null ? "" : String(initial.memberId)) : null,
  );
  const [error, setError] = useState<string | null>(null);
  const [usedCategories, setUsedCategories] = useState<string[]>([]);
  const categoryListId = useId();

  const memberValue = resolveMemberChoice(chosenMember, members);

  useEffect(() => {
    fetchCategories(type).then(setUsedCategories);
  }, [type]);

  const categories = useMemo(() => suggestedCategories(type, usedCategories), [type, usedCategories]);

  function handleTypeChange(next: TransactionType) {
    setType(next);
    setCategory("");
    setError(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const result = TransactionInputSchema.safeParse({
      type,
      amount: Number(amount),
      category,
      description,
      date,
      memberId: memberValue === "" ? null : Number(memberValue),
    });

    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Datos inválidos.");
      return;
    }

    try {
      await onSubmit(result.data);
    } catch (err) {
      setError(errorMessage(err));
      return;
    }
    // En edición el padre cierra el formulario: no hace falta vaciarlo.
    if (editing) return;
    setChosenMember(memberValue);
    setAmount("");
    setCategory("");
    setDescription("");
    setError(null);
    fetchCategories(type).then(setUsedCategories);
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={editing ? "Editar movimiento" : "Nuevo movimiento"}
      className={`flex flex-col gap-2 rounded-lg border bg-white p-3 dark:bg-zinc-900 ${
        editing ? "border-zinc-900 dark:border-zinc-300" : "border-zinc-200 dark:border-zinc-800"
      }`}
    >
      {editing && <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">Editar movimiento</p>}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="radiogroup"
          aria-label="Tipo de movimiento"
          className="flex shrink-0 rounded-md border border-zinc-300 p-0.5 dark:border-zinc-700"
        >
          {TYPE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={type === option.value}
              onClick={() => handleTypeChange(option.value)}
              className={`rounded px-2.5 py-1.5 text-sm font-medium transition-colors ${
                type === option.value
                  ? option.active
                  : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <input
          type="number"
          step="0.01"
          min="0"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError(null);
          }}
          placeholder="Cantidad"
          aria-label="Cantidad"
          className="w-24 shrink-0 rounded-md border border-zinc-300 px-2 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />

        <input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setError(null);
            // Un <input type="date"> incompleto devuelve "": solo se avisa con fecha completa.
            if (e.target.value) onDateChange?.(e.target.value);
          }}
          aria-label="Fecha"
          className="w-36 shrink-0 rounded-md border border-zinc-300 px-2 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />

        {members.length > 0 && (
          <select
            value={memberValue}
            onChange={(e) => {
              setChosenMember(e.target.value);
              setError(null);
            }}
            aria-label="Quién"
            className="w-32 shrink-0 rounded-md border border-zinc-300 px-2 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          >
            <option value="">Sin asignar</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        )}

        <input
          type="text"
          list={categoryListId}
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setError(null);
          }}
          placeholder="Categoría"
          aria-label="Categoría"
          className="min-w-[8rem] flex-1 rounded-md border border-zinc-300 px-2 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />
        <datalist id={categoryListId}>
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>

        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Descripción (opcional)"
          aria-label="Descripción"
          className="min-w-[10rem] flex-1 rounded-md border border-zinc-300 px-2 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />

        <button
          type="submit"
          className="shrink-0 rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {editing ? "Guardar" : "Agregar"}
        </button>

        {editing && (
          <button
            type="button"
            onClick={onCancel}
            className="shrink-0 rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Cancelar
          </button>
        )}
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </form>
  );
}
