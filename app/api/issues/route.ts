import { NextResponse } from "next/server";
import { db } from "@/src/lib/db";
import { issues, users } from "@/src/lib/schema";
import { and, eq, ilike, or } from "drizzle-orm";

export async function GET(request: Request) {
    const searchParams = new URL(request.url).searchParams;
    const status = searchParams.get("status");
    const assigneeIdParam = searchParams.get("assigneeId");
    const query = searchParams.get("q");

    const validStatuses = ["todo", "in_progress", "in_review", "done"] as const;
    if (status !== null && !validStatuses.includes(status as (typeof validStatuses)[number])) {
        return NextResponse.json(
            { error: "status must be one of: todo, in_progress, in_review, done" },
            { status: 400 }
        );
    }

    let assigneeId: number | undefined;
    if (assigneeIdParam !== null) {
        assigneeId = Number(assigneeIdParam);
        if (assigneeIdParam.trim() === "" || !Number.isSafeInteger(assigneeId)) {
            return NextResponse.json(
                { error: "assigneeId must be an integer" },
                { status: 400 }
            );
        }
    }

    try {
        const conditions = [];
        if (status !== null) {
            conditions.push(eq(issues.status, status as (typeof validStatuses)[number]));
        }
        if (assigneeId !== undefined) {
            conditions.push(eq(issues.assigneeId, assigneeId));
        }
        if (query !== null) {
            const pattern = `%${query}%`;
            conditions.push(or(ilike(issues.title, pattern), ilike(issues.description, pattern))!);
        }

        const allIssues = await db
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
            .where(and(...conditions));

        return NextResponse.json(allIssues);
    } catch (error) {
        console.error("Failed to fetch issues:", error);
        return NextResponse.json(
            { error: "Failed to fetch issues" },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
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
    const { title, description, status, priority, assigneeId, projectId } = input;

    if (typeof title !== "string" || title.trim().length === 0) {
        return NextResponse.json(
            { error: "title is required and must be a non-empty string" },
            { status: 400 }
        );
    }
    if (description !== undefined && typeof description !== "string") {
        return NextResponse.json(
            { error: "description must be a string" },
            { status: 400 }
        );
    }
    if (status !== undefined && !["todo", "in_progress", "in_review", "done"].includes(status as string)) {
        return NextResponse.json(
            { error: "status must be one of: todo, in_progress, in_review, done" },
            { status: 400 }
        );
    }
    if (priority !== undefined && !["low", "medium", "high"].includes(priority as string)) {
        return NextResponse.json(
            { error: "priority must be one of: low, medium, high" },
            { status: 400 }
        );
    }
    if (assigneeId !== undefined && (typeof assigneeId !== "number" || !Number.isInteger(assigneeId))) {
        return NextResponse.json(
            { error: "assigneeId must be an integer" },
            { status: 400 }
        );
    }
    if (typeof projectId !== "number" || !Number.isInteger(projectId)) {
        return NextResponse.json(
            { error: "projectId is required and must be an integer" },
            { status: 400 }
        );
    }

    try {
        const [createdIssue] = await db
            .insert(issues)
            .values({
                title: title.trim(),
                description: description as string | undefined,
                status: status as "todo" | "in_progress" | "in_review" | "done" | undefined,
                priority: priority as "low" | "medium" | "high" | undefined,
                assigneeId: assigneeId as number | undefined,
                projectId,
            })
            .returning();

        return NextResponse.json(createdIssue, { status: 201 });
    } catch (error) {
        console.error("Failed to create issue:", error);
        return NextResponse.json(
            { error: "Failed to create issue" },
            { status: 500 }
        );
    }
}
