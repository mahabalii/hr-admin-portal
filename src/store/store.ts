
import { configureStore } from "@reduxjs/toolkit";
import authReducer, {
  initialAuthState,
  type AuthState,
} from "./slices/authSlice";

const SESSION_KEY = "hr_admin_auth";

const getStoredAuth = (): AuthState => {
  try {
    const storedData = sessionStorage.getItem(SESSION_KEY);

    if (!storedData) {
      return initialAuthState;
    }

    const parsedData = JSON.parse(storedData);

    if (
      parsedData?.isAuthenticated === true &&
      parsedData?.user &&
      parsedData?.token
    ) {
      return {
        user: parsedData.user,
        token: parsedData.token,
        isAuthenticated: true,
      };
    }

    sessionStorage.removeItem(SESSION_KEY);
    return initialAuthState;
  } catch (error) {
    console.error("Session Restore Error:", error);
    return initialAuthState;
  }
};

export const store = configureStore({
  reducer: {
    auth: authReducer,
  },

  preloadedState: {
    auth: getStoredAuth(),
  },
});

// Automatically save Redux auth state in sessionStorage
store.subscribe(() => {
  try {
    const auth = store.getState().auth;

    if (
      auth.isAuthenticated &&
      auth.user &&
      auth.token
    ) {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify(auth)
      );
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch (error) {
    console.error("Session Save Error:", error);
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
