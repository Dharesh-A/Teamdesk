import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { GET, PATCH, DELETE } from "@/app/api/issues/[id]/route";
import { db } from "@/src/lib/db";
import { issues } from "@/src/lib/schema";
import { eq } from "drizzle-orm";

let testIssueId: number;

beforeAll(async () => {
    const [created] = await db
        .insert(issues)
        .values({ title: "__test__ detail target", projectId: 1 })
        .returning({ id: issues.id });
    testIssueId = created.id;
});

afterAll(async () => {
    await db.delete(issues).where(eq(issues.id, testIssueId));
});

function makeContext(id: string) {
    return { params: Promise.resolve({ id }) };
}

describe("GET /api/issues/:id", () => {
    it("returns the issue", async () => {
        const request = new Request(`http://localhost/api/issues/${testIssueId}`);
        const response = await GET(request, makeContext(String(testIssueId)));
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.id).toBe(testIssueId);
    });

    it("returns 404 for a nonexistent id", async () => {
        const request = new Request("http://localhost/api/issues/999999999");
        const response = await GET(request, makeContext("999999999"));

        expect(response.status).toBe(404);
    });

    it("returns 400 for a malformed id", async () => {
        const request = new Request("http://localhost/api/issues/abc");
        const response = await GET(request, makeContext("abc"));

        expect(response.status).toBe(400);
    });
});

describe("PATCH /api/issues/:id", () => {
    it("updates only the provided field", async () => {
        const request = new Request(`http://localhost/api/issues/${testIssueId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "in_progress" }),
        });
        const response = await PATCH(request, makeContext(String(testIssueId)));
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.status).toBe("in_progress");
        expect(data.title).toBe("__test__ detail target");
    });

    it("rejects an invalid priority", async () => {
        const request = new Request(`http://localhost/api/issues/${testIssueId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ priority: "urgent" }),
        });
        const response = await PATCH(request, makeContext(String(testIssueId)));

        expect(response.status).toBe(400);
    });
});

describe("DELETE /api/issues/:id", () => {
    it("deletes an issue and returns 404 afterward", async () => {
        const [toDelete] = await db
            .insert(issues)
            .values({ title: "__test__ delete target", projectId: 1 })
            .returning({ id: issues.id });

        const deleteRequest = new Request(
            `http://localhost/api/issues/${toDelete.id}`,
            { method: "DELETE" }
        );
        const deleteResponse = await DELETE(deleteRequest, makeContext(String(toDelete.id)));
        expect(deleteResponse.status).toBe(204);

        const getRequest = new Request(`http://localhost/api/issues/${toDelete.id}`);
        const getResponse = await GET(getRequest, makeContext(String(toDelete.id)));
        expect(getResponse.status).toBe(404);
    });
});