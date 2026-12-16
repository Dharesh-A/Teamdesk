import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { GET, POST } from "@/app/api/issues/[id]/comments/route";
import { db } from "@/src/lib/db";
import { issues, comments } from "@/src/lib/schema";
import { eq } from "drizzle-orm";

let testIssueId: number;

beforeAll(async () => {
    const [created] = await db
        .insert(issues)
        .values({ title: "__test__ comments target", projectId: 1 })
        .returning({ id: issues.id });
    testIssueId = created.id;
});

afterAll(async () => {
    await db.delete(issues).where(eq(issues.id, testIssueId));
});

function makeContext(id: string) {
    return { params: Promise.resolve({ id }) };
}

describe("POST /api/issues/:id/comments", () => {
    it("creates a comment with a valid author", async () => {
        const request = new Request(
            `http://localhost/api/issues/${testIssueId}/comments`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ authorId: 1, body: "__test__ comment" }),
            }
        );
        const response = await POST(request, makeContext(String(testIssueId)));
        const data = await response.json();

        expect(response.status).toBe(201);
        expect(data.body).toBe("__test__ comment");
        expect(data.author.id).toBe(1);
    });

    it("rejects a nonexistent author", async () => {
        const request = new Request(
            `http://localhost/api/issues/${testIssueId}/comments`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ authorId: 999999, body: "__test__ comment" }),
            }
        );
        const response = await POST(request, makeContext(String(testIssueId)));

        expect(response.status).toBe(400);
    });

    it("rejects an empty body", async () => {
        const request = new Request(
            `http://localhost/api/issues/${testIssueId}/comments`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ authorId: 1, body: "   " }),
            }
        );
        const response = await POST(request, makeContext(String(testIssueId)));

        expect(response.status).toBe(400);
    });

    it("404s for a nonexistent issue", async () => {
        const request = new Request(
            "http://localhost/api/issues/999999999/comments",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ authorId: 1, body: "__test__ comment" }),
            }
        );
        const response = await POST(request, makeContext("999999999"));

        expect(response.status).toBe(404);
    });
});

describe("GET /api/issues/:id/comments", () => {
    it("returns comments for the issue", async () => {
        const request = new Request(
            `http://localhost/api/issues/${testIssueId}/comments`
        );
        const response = await GET(request, makeContext(String(testIssueId)));
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(Array.isArray(data)).toBe(true);
    });
});