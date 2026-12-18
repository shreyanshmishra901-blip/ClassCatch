import { createContext, useContext } from "react";

export const TaskContext = createContext(null);

export function useTasks() {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error("useTasks must be used inside a TaskProvider");
  return ctx;
}

