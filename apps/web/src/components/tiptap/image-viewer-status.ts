import { createContext } from "react";
import type { ReactNode } from "react";

/** Shown in the bar of the full-screen image viewer, which covers the page: the exam puts its remaining time here. */
export const ImageViewerStatusContext = createContext<ReactNode>(null);
