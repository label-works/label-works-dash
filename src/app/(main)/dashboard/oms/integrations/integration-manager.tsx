"use client";

import { useState } from "react";

import { ChevronRight, Plus } from "lucide-react";

import { ActionButton, ActionForm } from "@/components/oms/forms";
import { Empty, PageHeader, TextInput } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type Connection, getProvider, PROVIDERS, type Provider } from "@/lib/integrations";

import { connectIntegration, disconnectIntegration, sync, testIntegration } from "../actions";

const panel = "w-full overflow-y-auto data-[side=right]:sm:max-w-md";

function status(connection: Connection, provider: Provider) {
  if (!provider.ready) return "Saved, adapter pending";
  if (!connection.lastTest) return "Not tested";
  return connection.lastTest.ok ? "Working" : "Failed";
}

export function IntegrationManager({ connections }: { connections: Connection[] }) {
  const [picking, setPicking] = useState(false);
  const [adding, setAdding] = useState<Provider | null>(null);
  const [viewing, setViewing] = useState("");
  const [search, setSearch] = useState("");

  const connected = new Set(connections.map((item) => item.provider));
  const matches = PROVIDERS.filter((item) =>
    `${item.name} ${item.category}`.toLowerCase().includes(search.toLowerCase()),
  );
  const categories = [...new Set(matches.map((item) => item.category))];
  const view = connections.find((item) => item.provider === viewing);
  const viewProvider = view ? getProvider(view.provider) : undefined;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Integrations" description="Stores, couriers, marketplaces and more.">
        <Button onClick={() => setPicking(true)}>
          <Plus />
          Add integration
        </Button>
      </PageHeader>

      {connections.length ? (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Integration</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {connections.map((connection) => {
                const provider = getProvider(connection.provider);
                if (!provider) return null;
                return (
                  <TableRow key={connection.provider}>
                    <TableCell className="font-medium">{provider.name}</TableCell>
                    <TableCell>{provider.category}</TableCell>
                    <TableCell className="text-muted-foreground">{connection.url || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={connection.lastTest?.ok === false ? "destructive" : "outline"}>
                        {status(connection, provider)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => setViewing(connection.provider)}>
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <Empty>Nothing connected yet. Use Add integration.</Empty>
      )}

      {/* First panel: choose a provider */}
      <Sheet open={picking} onOpenChange={setPicking}>
        <SheetContent className={panel}>
          <SheetHeader>
            <SheetTitle>Add integration</SheetTitle>
            <SheetDescription>Choose what you want to connect.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-4 px-4 pb-6">
            <Input
              aria-label="Search"
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {categories.map((category) => (
              <div key={category} className="flex flex-col gap-2">
                <h3 className="text-muted-foreground text-xs font-medium uppercase">{category}</h3>
                {matches
                  .filter((item) => item.category === category)
                  .map((provider) => (
                    <button
                      key={provider.id}
                      type="button"
                      onClick={() => setAdding(provider)}
                      className="hover:bg-muted flex cursor-pointer items-center justify-between rounded-lg border p-3 text-left"
                    >
                      <span className="font-medium">{provider.name}</span>
                      <span className="flex items-center gap-2">
                        {connected.has(provider.id) && <Badge variant="outline">Added</Badge>}
                        {!provider.ready && <Badge variant="secondary">Adapter soon</Badge>}
                        <ChevronRight className="size-4" />
                      </span>
                    </button>
                  ))}
              </div>
            ))}
          </div>

          {/* Second panel, stacked on the first: credentials */}
          <Sheet open={adding !== null} onOpenChange={(open) => !open && setAdding(null)}>
            <SheetContent className={panel}>
              {adding && (
                <>
                  <SheetHeader>
                    <SheetTitle>{adding.name}</SheetTitle>
                    <SheetDescription>{adding.help}</SheetDescription>
                  </SheetHeader>
                  <div className="px-4 pb-6">
                    <ActionForm
                      key={adding.id}
                      action={connectIntegration.bind(null, adding.id)}
                      submit={connected.has(adding.id) ? "Replace credentials" : "Save"}
                      onSuccess={() => {
                        setAdding(null);
                        setPicking(false);
                      }}
                    >
                      {adding.fields.map((field) => (
                        <TextInput
                          key={field.name}
                          label={field.label}
                          name={field.name}
                          type={field.secret ? "password" : "text"}
                          placeholder={field.placeholder}
                          autoComplete="off"
                          required
                        />
                      ))}
                    </ActionForm>
                  </div>
                </>
              )}
            </SheetContent>
          </Sheet>
        </SheetContent>
      </Sheet>

      {/* Connected integration: test, sync, remove */}
      <Sheet open={Boolean(view)} onOpenChange={(open) => !open && setViewing("")}>
        <SheetContent className={panel}>
          {view && viewProvider && (
            <>
              <SheetHeader>
                <SheetTitle>{viewProvider.name}</SheetTitle>
                <SheetDescription>{view.url || viewProvider.category}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-4 px-4 pb-6">
                <p className="rounded-lg border p-3">
                  {view.lastTest
                    ? `${view.lastTest.message} (${new Date(view.lastTest.at).toLocaleString("en-PK")})`
                    : status(view, viewProvider)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <ActionButton variant="default" action={testIntegration.bind(null, view.provider)}>
                    Test connection
                  </ActionButton>
                  {viewProvider.canSync && (
                    <ActionButton action={sync.bind(null, view.provider)}>Sync now</ActionButton>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setViewing("");
                      setAdding(viewProvider);
                      setPicking(true);
                    }}
                  >
                    Edit credentials
                  </Button>
                  <ActionButton variant="destructive" action={disconnectIntegration.bind(null, view.provider)}>
                    Remove
                  </ActionButton>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
