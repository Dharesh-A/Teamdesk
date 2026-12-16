import { NextResponse } from "next/server";
import { db } from "@/src/lib/db";
import { issues, users } from "@/src/lib/schema";
import { eq } from "drizzle-orm";

const VALID_STATUSES = ["todo", "in_progress", "in_review", "done"] as const;
const VALID_PRIORITIES = ["low", "medium", "high"] as const;

type IssueStatus = (typeof VALID_STATUSES)[number];
type IssuePriority = (typeof VALID_PRIORITIES)[number];

type RouteContext = {
    params: Promise<{ id: string }>;
};

function parseIssueId(rawId: string): number | null {
    if (!/^\d+$/.test(rawId)) {
        return null;
    }
    const parsed = Number(rawId);
    return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function GET(_request: Request, { params }: RouteContext) {
    const { id } = await params;
    const issueId = parseIssueId(id);

    if (issueId === null) {
        return NextResponse.json({ error: "Invalid issue id" }, { status: 400 });
    }

    try {
        const [issue] = await db
            .select({
                id: issues.id,
                title: issues.title,
                description: issues.description,
                status: issues.status,
                priority: issues.priority,
                createdAt: issues.createdAt,
                updatedAt: issues.updatedAt,
                assignee: {
                    id: users.id,
                    name: users.name,
                },
            })
            .from(issues)
            .leftJoin(users, eq(issues.assigneeId, users.id))
            .where(eq(issues.id, issueId));

        if (!issue) {
            return NextResponse.json({ error: "Issue not found" }, { status: 404 });
        }

        return NextResponse.json(issue);
    } catch (error) {
        console.error("Failed to fetch issue:", error);
        return NextResponse.json(
            { error: "Failed to fetch issue" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: Request, { params }: RouteContext) {
    const { id } = await params;
    const issueId = parseIssueId(id);

    if (issueId === null) {
        return NextResponse.json({ error: "Invalid issue id" }, { status: 400 });
    }

    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "Request body must be valid JSON" },
            { status: 400 }
        );
    }

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
        return NextResponse.json(
            { error: "Request body must be a JSON object" },
            { status: 400 }
        );
    }

    const input = body as Record<string, unknown>;
    const { title, description, status, priority, assigneeId } = input;

    const updates: {
        title?: string;
        description?: string;
        status?: IssueStatus;
        priority?: IssuePriority;
        assigneeId?: number;
    } = {};

    if (title !== undefined) {
        if (typeof title !== "string" || title.trim().length === 0) {
            return NextResponse.json(
                { error: "title must be a non-empty string" },
                { status: 400 }
            );
        }
        updates.title = title.trim();
    }

    if (description !== undefined) {
        if (typeof description !== "string") {
            return NextResponse.json(
                { error: "description must be a string" },
                { status: 400 }
            );
        }
        updates.description = description;
    }

    if (status !== undefined) {
        if (!VALID_STATUSES.includes(status as IssueStatus)) {
            return NextResponse.json(
                { error: "status must be one of: todo, in_progress, in_review, done" },
                { status: 400 }
            );
        }
        updates.status = status as IssueStatus;
    }

    if (priority !== undefined) {
        if (!VALID_PRIORITIES.includes(priority as IssuePriority)) {
            return NextResponse.json(
                { error: "priority must be one of: low, medium, high" },
                { status: 400 }
            );
        }
        updates.priority = priority as IssuePriority;
    }

    if (assigneeId !== undefined) {
        if (typeof assigneeId !== "number" || !Number.isInteger(assigneeId)) {
            return NextResponse.json(
                { error: "assigneeId must be an integer" },
                { status: 400 }
            );
        }
        updates.assigneeId = assigneeId;
    }

    if (Object.keys(updates).length === 0) {
        return NextResponse.json(
            { error: "At least one updatable field must be provided" },
            { status: 400 }
        );
    }

    try {
        const [updatedIssue] = await db
            .update(issues)
            .set({
                ...updates,
                updatedAt: new Date(),
            })
            .where(eq(issues.id, issueId))
            .returning();

        if (!updatedIssue) {
            return NextResponse.json({ error: "Issue not found" }, { status: 404 });
        }

        return NextResponse.json(updatedIssue);
    } catch (error) {
        console.error("Failed to update issue:", error);
        return NextResponse.json(
            { error: "Failed to update issue" },
            { status: 500 }
        );
    }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
    const { id } = await params;
    const issueId = parseIssueId(id);

    if (issueId === null) {
        return NextResponse.json({ error: "Invalid issue id" }, { status: 400 });
    }

    try {
        const [deletedIssue] = await db
            .delete(issues)
            .where(eq(issues.id, issueId))
            .returning({ id: issues.id });

        if (!deletedIssue) {
            return NextResponse.json({ error: "Issue not found" }, { status: 404 });
        }

        return new NextResponse(null, { status: 204 });
    } catch (error) {
        console.error("Failed to delete issue:", error);
        return NextResponse.json(
            { error: "Failed to delete issue" },
            { status: 500 }
        );
    }
}
