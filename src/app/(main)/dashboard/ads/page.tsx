import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/server/auth/guard";

export const metadata: Metadata = { title: "Meta Ads · Label Works" };

const STATS = [
  { label: "Ad spend", value: "Rs 48,500" },
  { label: "Reach", value: "126,400" },
  { label: "Orders from ads", value: "92" },
  { label: "Return on ad spend", value: "3.4x" },
];

const CAMPAIGNS = [
  { name: "Winter sale", status: "Active", budget: "Rs 2,000 / day", spend: "Rs 26,000", orders: 54, roas: "3.9x" },
  { name: "New arrivals", status: "Active", budget: "Rs 1,500 / day", spend: "Rs 18,000", orders: 31, roas: "3.1x" },
  { name: "Retargeting", status: "Paused", budget: "Rs 800 / day", spend: "Rs 4,500", orders: 7, roas: "1.8x" },
];

export default async function Page() {
  await requireUser();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-medium tracking-tight">Meta Ads</h1>
          <p className="text-muted-foreground text-sm">Preview with sample data. No ad account is connected yet.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled>
            Connect ad account
          </Button>
          <Button disabled>New campaign</Button>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Campaigns</CardTitle>
          <CardDescription>Sample data</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Campaign</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead className="text-right">Spend</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">ROAS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {CAMPAIGNS.map((campaign) => (
                <TableRow key={campaign.name}>
                  <TableCell className="font-medium">{campaign.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{campaign.status}</Badge>
                  </TableCell>
                  <TableCell>{campaign.budget}</TableCell>
                  <TableCell className="text-right tabular-nums">{campaign.spend}</TableCell>
                  <TableCell className="text-right tabular-nums">{campaign.orders}</TableCell>
                  <TableCell className="text-right tabular-nums">{campaign.roas}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
