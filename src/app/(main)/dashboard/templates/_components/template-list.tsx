"use client";

import { useEffect, useState } from "react";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CANVAS_ENABLED } from "@/config/features";
import { BUILT_IN_TEMPLATES, loadSavedTemplates, storeSavedTemplates, type Template } from "@/lib/templates";

const FILTERS = ["All", "Airway Bill", "Sticker", "Thank You Card"];

export function TemplateList() {
  const [filter, setFilter] = useState("All");
  const [saved, setSaved] = useState<Template[]>([]);

  useEffect(() => setSaved(loadSavedTemplates()), []);

  function remove(id: string) {
    const next = saved.filter((item) => item.id !== id);
    storeSavedTemplates(next);
    setSaved(next);
  }

  const visible = [...saved, ...BUILT_IN_TEMPLATES].filter((item) => filter === "All" || item.category === filter);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-medium tracking-tight">Templates</h1>
        {CANVAS_ENABLED && (
          <Button asChild>
            <Link href="/dashboard/canvas">New design</Link>
          </Button>
        )}
      </div>
      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList>
          {FILTERS.map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {visible.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <CardTitle>{item.name}</CardTitle>
              <CardDescription>
                {item.category} · {item.data ? "Saved by you" : "Built in"}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="bg-muted flex h-40 items-center justify-center rounded-lg">
                <div
                  className="bg-background rounded border shadow-sm"
                  style={{ height: 128, aspectRatio: `${item.width} / ${item.height}` }}
                />
              </div>
              <div className="flex gap-2">
                {CANVAS_ENABLED && (
                  <Button asChild size="sm" variant="secondary" className="flex-1">
                    <Link href={`/dashboard/canvas?template=${item.id}`}>Open in Canvas</Link>
                  </Button>
                )}
                {item.data && (
                  <Button size="sm" variant="ghost" onClick={() => remove(item.id)}>
                    Delete
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
