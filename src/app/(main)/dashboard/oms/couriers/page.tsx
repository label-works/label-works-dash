import type { Metadata } from "next";

import { ActionButton, ActionForm } from "@/components/oms/forms";
import { Empty, PageHeader, TextInput } from "@/components/oms/ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireStoreUser } from "@/server/oms/page-user";
import { listRiders } from "@/server/oms/riders";

import { createRider, toggleRider } from "../actions";

export const metadata: Metadata = { title: "Couriers · Label Works" };

export default async function Page() {
  const riders = await listRiders((await requireStoreUser()).uid);
  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <PageHeader title="Couriers" description="Private Rider is the default. Courier companies can be added later." />
      <Card>
        <CardHeader>
          <CardTitle>Private riders</CardTitle>
          <CardDescription>Your own delivery people.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {riders.length === 0 && <Empty>No riders yet.</Empty>}
          {riders.map((rider) => (
            <div key={rider.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div>
                <div className="text-sm font-medium">{rider.name}</div>
                <div className="text-muted-foreground text-xs">+{rider.phone}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{rider.active ? "Active" : "Inactive"}</Badge>
                <ActionButton variant="ghost" action={toggleRider.bind(null, rider.id, !rider.active)}>
                  {rider.active ? "Deactivate" : "Activate"}
                </ActionButton>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Add rider</CardTitle>
        </CardHeader>
        <CardContent>
          <ActionForm action={createRider} submit="Add rider">
            <TextInput label="Name" name="name" required />
            <TextInput label="Phone" name="phone" type="tel" placeholder="03001234567" required />
          </ActionForm>
        </CardContent>
      </Card>
    </div>
  );
}
