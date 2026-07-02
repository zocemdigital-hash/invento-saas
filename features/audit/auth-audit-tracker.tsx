"use client";

import { useEffect, useRef } from "react";

import { logAuthAuditAction } from "@/actions/auth-audit";

const SESSION_KEY = "him-audit-login-logged";

export function AuthAuditTracker() {
  const logged = useRef(false);

  useEffect(() => {
    if (logged.current) return;
    if (sessionStorage.getItem(SESSION_KEY)) return;
    logged.current = true;
    sessionStorage.setItem(SESSION_KEY, "1");
    void logAuthAuditAction("LOGIN");
  }, []);

  return null;
}
