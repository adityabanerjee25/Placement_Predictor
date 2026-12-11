"use client";;
import { createContext, useContext } from "react";

export const PolarFrameContext = createContext(null);

export function usePolarFrame() {
  return useContext(PolarFrameContext);
}
