"use client";

import { useEffect } from "react";

/** Liga os motores à página. O módulo só corre uma vez, mesmo que o efeito repita. */
export function Arranque() {
  useEffect(() => {
    void import("@/motor/arranque");
  }, []);
  return null;
}
