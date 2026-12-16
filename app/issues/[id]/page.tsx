"use client";

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { Issue } from "@/src/lib/types";

type CommentItem = {
  id: number;
  body: string;
  createdAt: string;
  author: {
    id: number;
    name: string;
  };
};

const KNOWN_USERS = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob" },
  { id: 3, name: "Carol" },
];

const STATUS_LABELS: Record<Issue["status"], string> = {
  todo: "To Do",
  in_progress: "In Progress",
  in_review: "In Review",
  done: "Done",
};

function IssueDetailContent() {
  const params = useParams<{ id: string }>();
  const issueId = params.id;

  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [authorId, setAuthorId] = useState<number>(KNOWN_USERS[0].id);
  const [commentBody, setCommentBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    const res = await fetch(`/api/issues/${issueId}/comments`);
    if (!res.ok) {
      throw new Error(`Failed to fetch comments (${res.status})`);
    }
    const data: CommentItem[] = await res.json();
    setComments(data);
  }, [issueId]);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const issueRes = await fetch(`/api/issues/${issueId}`);
        if (issueRes.status === 404) {
          if (active) {
            setNotFound(true);
          }
          return;
        }
        if (!issueRes.ok) {
          throw new Error(`Failed to fetch issue (${issueRes.status})`);
        }
        const issueData: Issue = await issueRes.json();

        const commentsRes = await fetch(`/api/issues/${issueId}/comments`);
        if (!commentsRes.ok) {
          throw new Error(`Failed to fetch comments (${commentsRes.status})`);
        }
        const commentsData: CommentItem[] = await commentsRes.json();

        if (active) {
          setIssue(issueData);
          setComments(commentsData);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load issue");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [issueId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    if (commentBody.trim().length === 0) {
      setSubmitError("Comment body cannot be empty.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/issues/${issueId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorId, body: commentBody }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errData?.error ?? `Failed to post comment (${res.status})`);
      }

      setCommentBody("");
      await fetchComments();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-50 p-6 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6">
          <Link
            href="/"
            className="text-sm text-zinc-600 hover:underline dark:text-zinc-400"
          >
            ← Back to Board
          </Link>
        </div>

        {loading && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Loading issue...</p>
        )}

        {notFound && !loading && (
          <div className="rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <h1 className="text-xl font-semibold">Issue not found</h1>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              No issue exists with ID {issueId}.
            </p>
          </div>
        )}

        {error && !loading && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}

        {issue && !loading && !notFound && !error && (
          <div className="space-y-8">
            <section className="rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
              <h1 className="text-2xl font-semibold">{issue.title}</h1>

              <div className="mt-4 flex flex-wrap gap-4 text-sm text-zinc-600 dark:text-zinc-400">
                <span>
                  Status:{" "}
                  <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                    {STATUS_LABELS[issue.status]}
                  </strong>
                </span>
                <span>
                  Priority:{" "}
                  <strong className="font-medium capitalize text-zinc-900 dark:text-zinc-100">
                    {issue.priority}
                  </strong>
                </span>
                <span>
                  Assignee:{" "}
                  <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                    {issue.assignee?.name ?? "Unassigned"}
                  </strong>
                </span>
              </div>

              <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Description
                </h2>
                <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-800 dark:text-zinc-200">
                  {issue.description && issue.description.trim().length > 0
                    ? issue.description
                    : "No description provided."}
                </p>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-semibold">
                Comments ({comments.length})
              </h2>

              {comments.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  No comments yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {comments.map((comment) => (
                    <li
                      key={comment.id}
                      className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {comment.author.name}
                        </span>
                        <time dateTime={comment.createdAt}>
                          {new Date(comment.createdAt).toLocaleString()}
                        </time>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-800 dark:text-zinc-200">
                        {comment.body}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <form
                onSubmit={handleSubmit}
                className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <h3 className="text-sm font-semibold">Add a comment</h3>

                <div className="mt-3 space-y-3">
                  <div>
                    <label
                      htmlFor="authorId"
                      className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                    >
                      Author
                    </label>
                    <select
                      id="authorId"
                      value={authorId}
                      onChange={(e) => setAuthorId(Number(e.target.value))}
                      className="mt-1 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                    >
                      {KNOWN_USERS.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="commentBody"
                      className="block text-xs font-medium text-zinc-600 dark:text-zinc-400"
                    >
                      Comment
                    </label>
                    <textarea
                      id="commentBody"
                      rows={3}
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder="Write a comment..."
                      className="mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm dark:border-zinc-700 dark:bg-zinc-800"
                    />
                  </div>

                  {submitError && (
                    <p className="text-xs text-red-600 dark:text-red-400">
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                  >
                    {submitting ? "Posting..." : "Post Comment"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

export default function IssueDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-zinc-50 p-6 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Loading...</p>
        </main>
      }
    >
      <IssueDetailContent />
    </Suspense>
  );
}