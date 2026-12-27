import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { supabase, isSupabaseConfigured, getCurrentUser } from "./supabase";
import { isDemoUser, setDemoActive, isDemoMode as isDemoModeLocal } from "./demo/demoSession";

const AuthContext = createContext({
  user: null,
  isDemo: false,
  loading: true,
  isInitialized: false,
  checkAuth: async () => null,
  signOut: async () => {},
  setUser: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  const checkAuth = useCallback(async () => {
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
      if (!currentUser) {
        setDemoActive(false);
      }
      return currentUser;
    } catch (err) {
      console.error("Auth verification error in AuthProvider:", err);
      setUser(null);
      setDemoActive(false);
      return null;
    } finally {
      setLoading(false);
      setIsInitialized(true);
    }
  }, []);

  useEffect(() => {
    let active = true;

    // Check session on mount
    checkAuth();

    let subscription = null;
    if (isSupabaseConfigured && supabase) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) {
          const nextUser = session?.user ?? null;
          // Do not let a null Supabase session overwrite an active local-only demo session!
          if (!nextUser && isDemoModeLocal()) {
            return;
          }
          setUser(nextUser);
          if (!nextUser) {
            setDemoActive(false);
          }
          setLoading(false);
          setIsInitialized(true);
        }
      });
      subscription = data?.subscription;
    }

    return () => {
      active = false;
      if (subscription) subscription.unsubscribe();
    };
  }, [checkAuth]);

  const signOut = useCallback(async () => {
    setDemoActive(false);
    if (isDemoModeLocal() || !isSupabaseConfigured || !supabase) {
      setUser(null);
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const isDemo = isDemoUser(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        isDemo,
        loading,
        isInitialized,
        checkAuth,
        signOut,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
