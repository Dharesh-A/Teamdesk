# Notes on using Concord MCP

This project was built as a trial of Concord MCP, to see how it actually
coordinates multiple AI coding agents on a real codebase, not as a finished
product. TeamDesk itself is still in progress; these notes are about how
Concord performed during that build.

TeamDesk's issue CRUD, search/filtering, Kanban board, and comments were
built by assigning scoped tasks to two AI coding agents, Antigravity (Google)
and Codex (OpenAI), coordinated through Concord MCP. Using two different
vendors meant one agent wasn't effectively reviewing its own sibling's work.

## Workflow

Each feature was assigned as a single, scoped task to one agent at a time.
Before any work began, `concord setup` registered both agents, and
`concord adapters status` confirmed they were reachable. Each task was
claimed through `start_work`, and completion was recorded through
`finish_work`, visible afterward in `concord tasks` with a version number
and timestamp. Every change was reviewed against the actual diff and tested
manually before being committed, nothing was merged on an agent's report
alone.

## Observations

- `concord adapters status` was genuinely useful upfront, it showed which
  agents were actually reachable and how (for example, Codex through a
  managed controller that can be steered mid-turn, Antigravity through a
  background wake mechanism) before any task was assigned.
- Claims and handoffs matched the real state of the code in every case I
  checked. The task history (`concord tasks`) is a legitimate record of who
  did what and when.
- Tasks were scoped to specific files up front, so collisions between the
  two agents didn't come up in this project. That also means I didn't get to
  see the overlap-detection feature handle a real conflict.

## Takeaway

For scoped task assignment with a human reviewing every change, Concord did
what it says: real claims, real handoffs, and an audit trail that held up
against the actual code.