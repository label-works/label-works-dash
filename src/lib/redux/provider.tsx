"use client";

import { type ReactNode, useState } from "react";

import { Provider } from "react-redux";

import type { SessionUser } from "./slices/auth-slice";
import { makeStore } from "./store";

export function StoreProvider({ user, children }: { user: SessionUser | null; children: ReactNode }) {
  const [store] = useState(() => makeStore(user));
  return <Provider store={store}>{children}</Provider>;
}
