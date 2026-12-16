"use client";

import { useState, useTransition } from "react";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PayStudent } from "./collector-parts";
import { searchStudentForPaymentQuery } from "./query-actions";

export function StudentSearch({ onSelect }: { onSelect: (s: PayStudent) => void }) {
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PayStudent[] | null>(null);

  function search() {
    if (!query.trim()) return;
    startTransition(async () => {
      try {
        setResults(await searchStudentForPaymentQuery({ query: query.trim() }));
      } catch {
        toast.error("Could not search students.");
      }
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          autoFocus
          aria-label="Search students"
          placeholder="Search by name or student ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
        />
        <Button onClick={search} disabled={pending || !query.trim()} aria-label="Search">
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Search className="size-4" aria-hidden />}
        </Button>
      </div>
      {results !== null && results.length === 0 && <p className="text-sm text-muted-foreground">No active student matches “{query.trim()}”.</p>}
      {results !== null && results.length > 0 && (
        <ul className="divide-y rounded-xl border">
          {results.map((s) => (
            <li key={s.id}>
              <button type="button" className="w-full px-4 py-2.5 text-left transition-colors hover:bg-muted" onClick={() => onSelect(s)}>
                <span className="font-medium">{s.fullName}</span>
                <span className="ml-2 text-xs text-muted-foreground">{s.studentCode} · {s.className} {s.sectionName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
