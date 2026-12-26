import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export interface MetaPage {
  id: string;
  name: string;
  instagram: { id: string; username: string } | null;
}

export type Platform = "facebook" | "instagram";

export interface PublishInput {
  pageId: string;
  platforms: Platform[];
  message: string;
  imageUrl?: string;
}

export interface PublishResult {
  platform: Platform;
  ok: boolean;
  error?: string;
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error ?? `Request failed (${response.status})`);
  return body as T;
}

export const fetchPages = createAsyncThunk("social/fetchPages", () => api<{ pages: MetaPage[] }>("/api/meta/accounts"));

export const publishPost = createAsyncThunk("social/publish", (input: PublishInput) =>
  api<{ results: PublishResult[] }>("/api/meta/publish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  }),
);

interface SocialState {
  pages: MetaPage[];
  loading: boolean;
  publishing: boolean;
  error: string | null;
}

const initialState: SocialState = { pages: [], loading: false, publishing: false, error: null };

export const socialSlice = createSlice({
  name: "social",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPages.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPages.fulfilled, (state, action) => {
        state.loading = false;
        state.pages = action.payload.pages;
      })
      .addCase(fetchPages.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? "Could not load accounts.";
      })
      .addCase(publishPost.pending, (state) => {
        state.publishing = true;
      })
      .addCase(publishPost.fulfilled, (state) => {
        state.publishing = false;
      })
      .addCase(publishPost.rejected, (state) => {
        state.publishing = false;
      });
  },
});
