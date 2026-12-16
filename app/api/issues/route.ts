import { NextResponse } from "next/server";
import { db } from "@/src/lib/db";
import { issues, users } from "@/src/lib/schema";
import { eq } from "drizzle-orm";

export async function GET() {
    try {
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
            .leftJoin(users, eq(issues.assigneeId, users.id));

        return NextResponse.json(allIssues);
    } catch (error) {
        console.error("Failed to fetch issues:", error);
        return NextResponse.json(
            { error: "Failed to fetch issues" },
            { status: 500 }
        );
    }
}