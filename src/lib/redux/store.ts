import { configureStore } from "@reduxjs/toolkit";

import { authSlice, type SessionUser } from "./slices/auth-slice";
import { socialSlice } from "./slices/social-slice";

export const makeStore = (user: SessionUser | null) =>
  configureStore({
    reducer: { auth: authSlice.reducer, social: socialSlice.reducer },
    preloadedState: { auth: { user } },
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
