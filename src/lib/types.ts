export type IssueStatus = "todo" | "in_progress" | "in_review" | "done";
export type IssuePriority = "low" | "medium" | "high";

export type Issue = {
  id: number;
  title: string;
  description: string | null;
  status: IssueStatus;
  priority: IssuePriority;
  createdAt: string;
  updatedAt: string;
  assignee: { id: number; name: string } | null;
};
