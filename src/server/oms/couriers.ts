import "server-only";

import type { Order, Rider, Shipment } from "@/lib/oms/types";

import { randomBytes } from "node:crypto";

/** Add a courier company by implementing this and registering it below. */
export interface CourierAdapter {
  id: string;
  name: string;
  book(order: Order, rider: Rider): Promise<Shipment>;
}

const privateRider: CourierAdapter = {
  id: "private-rider",
  name: "Private Rider",
  async book(_order, rider) {
    return {
      courier: "private-rider",
      riderId: rider.id,
      riderName: rider.name,
      tracking: `PR-${randomBytes(4).toString("hex").toUpperCase()}`,
      bookedAt: Date.now(),
    };
  },
};

export const couriers: Record<string, CourierAdapter> = { [privateRider.id]: privateRider };
