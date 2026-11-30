import React, { createContext, useContext, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { fetchUserProfile } from "./redux/profileSlice";
import MinddoSplashScreen from "./components/MinddoSplashScreen";

const SplashContext = createContext({
  isSplashVisible: false,
  isFadingOut: false,
  triggerSplashTransition: async () => { },
  showSplash: () => { },
  hideSplash: () => { },
});

export const SPLASH_ANIMATION_DURATION = 5200;

export function SplashProvider({ children }) {
  const [splashState, setSplashState] = useState({
    isVisible: true, // Visible immediately on initial app startup
    isFadingOut: false,
  });

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const transitionActiveRef = useRef(false);
  const fadeTimeoutRef = useRef(null);

  const clearFadeTimeout = useCallback(() => {
    if (fadeTimeoutRef.current) {
      clearTimeout(fadeTimeoutRef.current);
      fadeTimeoutRef.current = null;
    }
  }, []);

  const showSplash = useCallback(() => {
    clearFadeTimeout();
    setSplashState({ isVisible: true, isFadingOut: false });
  }, [clearFadeTimeout]);

  const hideSplash = useCallback(() => {
    clearFadeTimeout();
    setSplashState((prev) => {
      if (!prev.isVisible) return prev;
      return { ...prev, isFadingOut: true };
    });
    fadeTimeoutRef.current = setTimeout(() => {
      setSplashState({ isVisible: false, isFadingOut: false });
      transitionActiveRef.current = false;
      fadeTimeoutRef.current = null;
    }, 350);
  }, [clearFadeTimeout]);

  const triggerSplashTransition = useCallback(
    async (targetPath = "/dashboard", minDuration = SPLASH_ANIMATION_DURATION) => {
      if (transitionActiveRef.current) return;
      transitionActiveRef.current = true;

      // 1. Immediately show splash screen while loading
      showSplash();

      // 2. Concurrently preload profile data
      const profilePromise = dispatch(fetchUserProfile()).catch((err) => {
        console.debug("Profile preload non-fatal warning:", err);
      });

      const timerPromise =
        minDuration > 0
          ? new Promise((resolve) => setTimeout(resolve, minDuration))
          : Promise.resolve();

      // 3. Navigate underneath while covered by splash screen
      if (targetPath) {
        navigate(targetPath, { replace: true });
      }

      await Promise.all([profilePromise, timerPromise]);

      // 4. Hide immediately once loading & full animation finish
      hideSplash();
    },
    [navigate, dispatch, showSplash, hideSplash]
  );

  return (
    <SplashContext.Provider
      value={{
        isSplashVisible: splashState.isVisible,
        isFadingOut: splashState.isFadingOut,
        triggerSplashTransition,
        showSplash,
        hideSplash,
        setSplashState,
      }}
    >
      {splashState.isVisible && (
        <MinddoSplashScreen isFadingOut={splashState.isFadingOut} />
      )}
      {children}
    </SplashContext.Provider>
  );
}

export function useSplash() {
  return useContext(SplashContext);
}
