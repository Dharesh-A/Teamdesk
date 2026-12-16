import { describe, it, expect, afterEach } from "vitest";
import { GET, POST } from "@/app/api/issues/route";
import { db } from "@/src/lib/db";
import { issues } from "@/src/lib/schema";
import { eq } from "drizzle-orm";

const TEST_TITLE = "__test__ sample issue";

afterEach(async () => {
    await db.delete(issues).where(eq(issues.title, TEST_TITLE));
});

describe("GET /api/issues", () => {
    it("returns a list of issues", async () => {
        const request = new Request("http://localhost/api/issues");
        const response = await GET(request);
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(Array.isArray(data)).toBe(true);
    });
});

describe("POST /api/issues", () => {
    it("creates an issue with valid input", async () => {
        const request = new Request("http://localhost/api/issues", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: TEST_TITLE, projectId: 1 }),
        });

        const response = await POST(request);
        const data = await response.json();

        expect(response.status).toBe(201);
        expect(data.title).toBe(TEST_TITLE);
        expect(data.status).toBe("todo");
        expect(data.priority).toBe("medium");
    });

    it("rejects a missing title", async () => {
        const request = new Request("http://localhost/api/issues", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId: 1 }),
        });

        const response = await POST(request);
        const data = await response.json();

        expect(response.status).toBe(400);
        expect(data.error).toBeDefined();
    });

    it("rejects an invalid status", async () => {
        const request = new Request("http://localhost/api/issues", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title: TEST_TITLE,
                projectId: 1,
                status: "not_a_real_status",
            }),
        });

        const response = await POST(request);
        expect(response.status).toBe(400);
    });
});