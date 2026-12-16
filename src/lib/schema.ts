import {
    pgTable,
    serial,
    text,
    varchar,
    timestamp,
    integer,
    pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const statusEnum = pgEnum("status", [
    "todo",
    "in_progress",
    "in_review",
    "done",
]);

export const priorityEnum = pgEnum("priority", ["low", "medium", "high"]);

export const users = pgTable("users", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    email: varchar("email", { length: 255 }).notNull().unique(),
});

export const projects = pgTable("projects", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const issues = pgTable("issues", {
    id: serial("id").primaryKey(),
    projectId: integer("project_id")
        .notNull()
        .references(() => projects.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description").default(""),
    status: statusEnum("status").notNull().default("todo"),
    priority: priorityEnum("priority").notNull().default("medium"),
    assigneeId: integer("assignee_id").references(() => users.id, {
        onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const comments = pgTable("comments", {
    id: serial("id").primaryKey(),
    issueId: integer("issue_id")
        .notNull()
        .references(() => issues.id, { onDelete: "cascade" }),
    authorId: integer("author_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const issuesRelations = relations(issues, ({ one, many }) => ({
    project: one(projects, {
        fields: [issues.projectId],
        references: [projects.id],
    }),
    assignee: one(users, {
        fields: [issues.assigneeId],
        references: [users.id],
    }),
    comments: many(comments),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
    issue: one(issues, {
        fields: [comments.issueId],
        references: [issues.id],
    }),
    author: one(users, {
        fields: [comments.authorId],
        references: [users.id],
    }),
}));

export const projectsRelations = relations(projects, ({ many }) => ({
    issues: many(issues),
}));

export const usersRelations = relations(users, ({ many }) => ({
    assignedIssues: many(issues),
    comments: many(comments),
}));