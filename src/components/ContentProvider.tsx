"use client";

import { createContext, useContext } from "react";
import type { PublicContent } from "@/lib/content-fields";

const Context = createContext<PublicContent>({});
export const ContentProvider = Context.Provider;
/** The content of the site, as edited in the admin. */
export const useContent = () => useContext(Context);
