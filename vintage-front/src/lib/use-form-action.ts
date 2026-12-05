"use client";
import { useState, useTransition } from "react";
import type { FormState } from "./actions";

/**
 * Server action-г формоос дуудна. <form action> алдаа гарсан ч формыг цэвэрлэдэг тул
 * onSubmit ашиглаж, бичсэн утгыг хадгална. run: формгүйгээр (бэлдсэн FormData-аар) дуудна.
 */
export function useFormAction(fn: (prev: FormState, data: FormData) => Promise<FormState>) {
  const [state, setState] = useState<FormState>({});
  const [pending, start] = useTransition();
  const run = (data: FormData, then?: (res: FormState) => void) =>
    start(async () => {
      const res = await fn({}, data);
      setState(res);
      then?.(res);
    });
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    run(new FormData(e.currentTarget));
  };
  return { state, pending, onSubmit, run };
}
