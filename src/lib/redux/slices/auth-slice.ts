import { createSlice } from "@reduxjs/toolkit";

export type Role = "admin" | "customer";
export type AccountStatus = "pending" | "approved" | "verified" | "rejected" | "suspended";

export interface SessionUser {
  uid: string;
  name: string;
  email: string;
  avatar: string;
  role: Role;
  status: AccountStatus;
  phone: string;
}

export interface AuthState {
  user: SessionUser | null;
}

export const authSlice = createSlice({
  name: "auth",
  initialState: { user: null } as AuthState,
  reducers: {},
});
