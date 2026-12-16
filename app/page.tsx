"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Issue, IssueStatus } from "@/src/lib/types";

const COLUMNS: { status: IssueStatus; title: string }[] = [
  { status: "todo", title: "To Do" },
  { status: "in_progress", title: "In Progress" },
  { status: "in_review", title: "In Review" },
  { status: "done", title: "Done" },
];

export default function Home() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [assigneeOptions, setAssigneeOptions] = useState<{ id: number; name: string }[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    let active = true;

    async function loadIssues() {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (assigneeFilter) params.set("assigneeId", assigneeFilter);
      if (debouncedSearch) params.set("q", debouncedSearch);
      const query = params.toString();

      try {
        setError(null);
        const res = await fetch(`/api/issues${query ? `?${query}` : ""}`);
        if (!res.ok) {
          throw new Error(`Failed to fetch issues (${res.status})`);
        }
        const data: Issue[] = await res.json();
        if (active) {
          setIssues(data);
          setAssigneeOptions((current) => {
            const options = new Map(current.map((assignee) => [assignee.id, assignee]));
            for (const issue of data) {
              if (issue.assignee) options.set(issue.assignee.id, issue.assignee);
            }
            return Array.from(options.values()).sort((a, b) => a.name.localeCompare(b.name));
          });
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load issues");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadIssues();

    return () => {
      active = false;
    };
  }, [statusFilter, assigneeFilter, debouncedSearch]);

  return (
    <main className="min-h-screen bg-zinc-50 p-6 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">TeamDesk Board</h1>
      </header>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search title or description"
          aria-label="Search issues by title or description"
          className="min-w-0 flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        />
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter issues by status"
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          <option value="">All statuses</option>
          {COLUMNS.map((column) => (
            <option key={column.status} value={column.status}>{column.title}</option>
          ))}
        </select>
        <select
          value={assigneeFilter}
          onChange={(event) => setAssigneeFilter(event.target.value)}
          aria-label="Filter issues by assignee"
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
        >
          <option value="">All assignees</option>
          {assigneeOptions.map((assignee) => (
            <option key={assignee.id} value={assignee.id}>{assignee.name}</option>
          ))}
        </select>
      </div>

      {loading && <p className="text-sm text-zinc-600 dark:text-zinc-400">Loading issues...</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {!loading && !error && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {COLUMNS.map((column) => {
            const columnIssues = issues.filter((issue) => issue.status === column.status);
            return (
              <section
                key={column.status}
                className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-100 p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-300">
                    {column.title}
                  </h2>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {columnIssues.length}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {columnIssues.length === 0 ? (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">No issues</p>
                  ) : (
                    columnIssues.map((issue) => (
                      <Link
                        key={issue.id}
                        href={`/issues/${issue.id}`}
                        className="block rounded-md border border-zinc-200 bg-white p-3 shadow-xs transition-colors hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:border-zinc-500"
                      >
                        <h3 className="text-sm font-medium">{issue.title}</h3>
                        <div className="mt-2 flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                          <span className="capitalize">Priority: {issue.priority}</span>
                          <span>{issue.assignee?.name ?? "Unassigned"}</span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
