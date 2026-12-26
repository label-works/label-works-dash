"use client";

import { useState } from "react";

import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/** A list of title and text blocks. The value is submitted as JSON in one hidden field. */
export function Repeater({
  name,
  label,
  titleKey,
  textKey,
  titleLabel,
  textLabel,
  initial = [],
}: {
  name: string;
  label: string;
  titleKey: string;
  textKey: string;
  titleLabel: string;
  textLabel: string;
  initial?: object[];
}) {
  const [rows, setRows] = useState(() =>
    (initial as Record<string, string>[]).map((row, key) => ({ key, title: row[titleKey], text: row[textKey] })),
  );
  const update = (key: number, change: { title?: string; text?: string }) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)));

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <input
        type="hidden"
        name={name}
        value={JSON.stringify(rows.map((row) => ({ [titleKey]: row.title, [textKey]: row.text })))}
      />
      {rows.map((row) => (
        <div key={row.key} className="flex flex-col gap-2 rounded-lg border p-3">
          <div className="flex gap-2">
            <Input
              aria-label={titleLabel}
              placeholder={titleLabel}
              value={row.title}
              onChange={(e) => update(row.key, { title: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remove"
              onClick={() => setRows(rows.filter((item) => item.key !== row.key))}
            >
              <Trash2 />
            </Button>
          </div>
          <Textarea
            aria-label={textLabel}
            placeholder={textLabel}
            rows={3}
            value={row.text}
            onChange={(e) => update(row.key, { text: e.target.value })}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="self-start"
        onClick={() => setRows([...rows, { key: Math.max(-1, ...rows.map((r) => r.key)) + 1, title: "", text: "" }])}
      >
        <Plus />
        Add block
      </Button>
    </div>
  );
}
