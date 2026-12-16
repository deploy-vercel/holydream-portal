import { Suspense } from "react";
import { ListToolbar, type FilterDef } from "@/components/shared/list-toolbar";
import { LEAVE_TYPES } from "./schemas";
import { LEAVE_TYPE_TEXT } from "./rules";

/** Search plus type (and, on the school-wide board, student/teacher) filters. State lives in the URL via ListToolbar. */
export function LeaveFilterBar({ allowPersonFilter }: { allowPersonFilter: boolean }) {
  const filters: FilterDef[] = [
    { key: "type", label: "Type", options: LEAVE_TYPES.map((t) => ({ value: t, label: LEAVE_TYPE_TEXT[t].label })) },
  ];
  if (allowPersonFilter) {
    filters.unshift({ key: "person", label: "Who", options: [{ value: "student", label: "Students" }, { value: "teacher", label: "Teachers" }] });
  }
  return (
    <Suspense fallback={null}>
      <ListToolbar placeholder={allowPersonFilter ? "Search student or teacher" : "Search name or ID"} filters={filters} />
    </Suspense>
  );
}
