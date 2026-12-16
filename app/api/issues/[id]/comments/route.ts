import { NextResponse } from "next/server";
import { db } from "@/src/lib/db";
import { comments, issues, users } from "@/src/lib/schema";
import { asc, eq } from "drizzle-orm";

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
            .select({ id: issues.id })
            .from(issues)
            .where(eq(issues.id, issueId));

        if (!issue) {
            return NextResponse.json({ error: "Issue not found" }, { status: 404 });
        }

        const issueComments = await db
            .select({
                id: comments.id,
                body: comments.body,
                createdAt: comments.createdAt,
                author: {
                    id: users.id,
                    name: users.name,
                },
            })
            .from(comments)
            .innerJoin(users, eq(comments.authorId, users.id))
            .where(eq(comments.issueId, issueId))
            .orderBy(asc(comments.createdAt), asc(comments.id));

        return NextResponse.json(issueComments);
    } catch (error) {
        console.error("Failed to fetch comments:", error);
        return NextResponse.json(
            { error: "Failed to fetch comments" },
            { status: 500 }
        );
    }
}

export async function POST(request: Request, { params }: RouteContext) {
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
    const { authorId, body: commentBody } = input;

    if (typeof authorId !== "number" || !Number.isInteger(authorId)) {
        return NextResponse.json(
            { error: "authorId is required and must be an integer" },
            { status: 400 }
        );
    }

    if (typeof commentBody !== "string" || commentBody.trim().length === 0) {
        return NextResponse.json(
            { error: "body is required and must be a non-empty string" },
            { status: 400 }
        );
    }

    try {
        const [issue] = await db
            .select({ id: issues.id })
            .from(issues)
            .where(eq(issues.id, issueId));

        if (!issue) {
            return NextResponse.json({ error: "Issue not found" }, { status: 404 });
        }

        const [inserted] = await db
            .insert(comments)
            .values({
                issueId,
                authorId,
                body: commentBody.trim(),
            })
            .returning({ id: comments.id });

        const [createdComment] = await db
            .select({
                id: comments.id,
                body: comments.body,
                createdAt: comments.createdAt,
                author: {
                    id: users.id,
                    name: users.name,
                },
            })
            .from(comments)
            .innerJoin(users, eq(comments.authorId, users.id))
            .where(eq(comments.id, inserted.id));

        return NextResponse.json(createdComment, { status: 201 });
    } catch (error) {
        const pgCode =
            typeof error === "object" && error !== null
                ? (error as { code?: string; cause?: { code?: string } }).code ??
                  (error as { cause?: { code?: string } }).cause?.code
                : undefined;

        if (pgCode === "23503") {
            return NextResponse.json(
                { error: "authorId must reference an existing user" },
                { status: 400 }
            );
        }

        console.error("Failed to create comment:", error);
        return NextResponse.json(
            { error: "Failed to create comment" },
            { status: 500 }
        );
    }
}
