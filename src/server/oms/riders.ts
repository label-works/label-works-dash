import "server-only";

import type { Rider } from "@/lib/oms/types";

import { col, list } from "./db";

export const listRiders = (uid: string) => list<Rider>(uid, "riders", "createdAt");

export const addRider = (uid: string, name: string, phone: string) =>
  col(uid, "riders").add({ name, phone, active: true, createdAt: Date.now() });

export const setRiderActive = (uid: string, id: string, active: boolean) =>
  col(uid, "riders").doc(id).update({ active });
