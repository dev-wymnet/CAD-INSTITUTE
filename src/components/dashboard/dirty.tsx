"use client";

import { createContext } from "react";

/** Lets custom fields (uploads, galleries, pickers) tell their form something changed. */
export const DirtyContext = createContext<() => void>(() => {});
