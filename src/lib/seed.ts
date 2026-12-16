import "dotenv/config";
import { db } from "./db";
import { users, projects, issues } from "./schema";

async function seed() {
    const [alice] = await db
        .insert(users)
        .values({ name: "Alice", email: "alice@example.com" })
        .returning();
    const [bob] = await db
        .insert(users)
        .values({ name: "Bob", email: "bob@example.com" })
        .returning();
    const [carol] = await db
        .insert(users)
        .values({ name: "Carol", email: "carol@example.com" })
        .returning();

    const [project] = await db
        .insert(projects)
        .values({ name: "TeamDesk MVP" })
        .returning();

    await db.insert(issues).values([
        {
            projectId: project.id,
            title: "Set up project board",
            description: "Create the initial Kanban columns.",
            status: "done",
            priority: "high",
            assigneeId: alice.id,
        },
        {
            projectId: project.id,
            title: "Build issue detail page",
            description: "Show comments and allow editing.",
            status: "in_progress",
            priority: "medium",
            assigneeId: bob.id,
        },
        {
            projectId: project.id,
            title: "Add search and filters",
            description: "Filter by status and assignee, search by title.",
            status: "todo",
            priority: "medium",
            assigneeId: carol.id,
        },
    ]);

    console.log("Seed complete.");
    process.exit(0);
}

seed().catch((err) => {
    console.error(err);
    process.exit(1);
});