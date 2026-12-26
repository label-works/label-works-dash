"use client";

import { useState } from "react";

import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";

import { ActionForm, type ActionResult } from "@/components/oms/forms";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export interface EditorField {
  name: string;
  label: string;
  type?: "text" | "textarea" | "select" | "checkbox" | "number" | "url";
  options?: { value: string; label: string }[];
}

type Item = Record<string, string | number | boolean>;

/** Add, edit, reorder and remove a list of records, then save the whole list at once. */
export function ListEditor({
  action,
  fields,
  initial,
  blank,
  titleField,
  addLabel,
}: {
  action: (state: ActionResult, form: FormData) => Promise<ActionResult>;
  fields: EditorField[];
  initial: object[];
  blank: object;
  titleField: string;
  addLabel: string;
}) {
  const [rows, setRows] = useState(() => (initial as Item[]).map((item, key) => ({ key, open: false, item })));

  const set = (key: number, name: string, value: Item[string]) =>
    setRows((current) =>
      current.map((row) => (row.key === key ? { ...row, item: { ...row.item, [name]: value } } : row)),
    );
  const move = (index: number, step: number) => {
    const next = [...rows];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setRows(next);
  };
  const add = () =>
    setRows([...rows, { key: Math.max(-1, ...rows.map((r) => r.key)) + 1, open: true, item: { ...(blank as Item) } }]);

  return (
    <ActionForm action={action} submit="Save changes" keepValues>
      <input type="hidden" name="items" value={JSON.stringify(rows.map((row) => row.item))} />
      {rows.map((row, index) => {
        const chosen = fields.find((field) => field.name === titleField);
        const raw = String(row.item[titleField] ?? "");
        const title = chosen?.options?.find((option) => option.value === raw)?.label ?? raw;
        return (
          <div key={row.key} className="rounded-lg border">
            <div className="flex items-center gap-1 p-2">
              <button
                type="button"
                aria-expanded={row.open}
                className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm font-medium"
                onClick={() => setRows(rows.map((r) => (r.key === row.key ? { ...r, open: !r.open } : r)))}
              >
                <ChevronDown className={row.open ? "size-4 rotate-180" : "size-4"} />
                <span className="truncate">
                  {title || "New item"}
                  {row.item.title && titleField !== "title" ? ` — ${row.item.title}` : ""}
                </span>
              </button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Move up"
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Move down"
                disabled={index === rows.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Remove"
                onClick={() => setRows(rows.filter((r) => r.key !== row.key))}
              >
                <Trash2 />
              </Button>
            </div>
            {row.open && (
              <div className="flex flex-col gap-3 border-t p-3">
                {fields.map((field) => {
                  const id = `${field.name}-${row.key}`;
                  const value = row.item[field.name];
                  if (field.type === "checkbox") {
                    return (
                      <label key={field.name} className="flex items-center gap-2 text-sm font-medium">
                        <input
                          type="checkbox"
                          className="accent-primary size-4"
                          checked={Boolean(value)}
                          onChange={(e) => set(row.key, field.name, e.target.checked)}
                        />
                        {field.label}
                      </label>
                    );
                  }
                  return (
                    <div key={field.name} className="flex flex-col gap-1.5">
                      <label htmlFor={id} className="text-sm font-medium">
                        {field.label}
                      </label>
                      {field.type === "textarea" ? (
                        <Textarea
                          id={id}
                          rows={5}
                          value={String(value ?? "")}
                          onChange={(e) => set(row.key, field.name, e.target.value)}
                        />
                      ) : field.type === "select" ? (
                        <select
                          id={id}
                          className="border-input bg-background h-9 rounded-md border px-2 text-sm"
                          value={String(value ?? "")}
                          onChange={(e) => set(row.key, field.name, e.target.value)}
                        >
                          {field.options?.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Input
                          id={id}
                          type={field.type ?? "text"}
                          value={String(value ?? "")}
                          onChange={(e) => set(row.key, field.name, e.target.value)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      <Button type="button" variant="outline" className="self-start" onClick={add}>
        <Plus />
        {addLabel}
      </Button>
    </ActionForm>
  );
}
