import React, { createContext, useContext, useState } from "react";
import type { Template } from "@/src/api";

export type LineItem = { id: string; name: string; price: number; qty: number };

type Draft = {
  template: Template | null;
  values: Record<string, any>;
  lineItems: LineItem[];
};

type DraftState = Draft & {
  startDraft: (template: Template) => void;
  setValue: (key: string, value: any) => void;
  setValues: (values: Record<string, any>) => void;
  setLineItems: (items: LineItem[]) => void;
  reset: () => void;
};

const DraftContext = createContext<DraftState>({} as DraftState);
export const useDraft = () => useContext(DraftContext);

export function DraftProvider({ children }: { children: React.ReactNode }) {
  const [template, setTemplate] = useState<Template | null>(null);
  const [values, setValuesState] = useState<Record<string, any>>({});
  const [lineItems, setLineItems] = useState<LineItem[]>([]);

  const startDraft = (t: Template) => {
    setTemplate(t);
    setValuesState({});
    setLineItems([]);
  };
  const setValue = (key: string, value: any) =>
    setValuesState((prev) => ({ ...prev, [key]: value }));
  const setValues = (v: Record<string, any>) => setValuesState(v);
  const reset = () => {
    setTemplate(null);
    setValuesState({});
    setLineItems([]);
  };

  return (
    <DraftContext.Provider
      value={{ template, values, lineItems, startDraft, setValue, setValues, setLineItems, reset }}
    >
      {children}
    </DraftContext.Provider>
  );
}
