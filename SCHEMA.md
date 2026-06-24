# SCHEMA.md — Database Schema Design Document

> **DecodeLabs Project 3: Database Integration**
> This document explains the schema design decisions for the MongoDB + Mongoose implementation.

---

## Entity-Relationship Overview

```
┌──────────────────┐       1:1        ┌──────────────────────┐
│      User        │─────────────────▶│    UserProfile       │
│──────────────────│                  │──────────────────────│
│ _id (PK)         │                  │ _id (PK)             │
│ username (UNIQUE) │                  │ user (FK → User, UQ) │
│ email (UNIQUE)   │                  │ bio                  │
│ password         │                  │ avatarUrl            │
│ role             │                  │ age (CHECK ≥ 18)     │
│ createdAt        │                  │ location             │
│ updatedAt        │                  │ createdAt            │
└──────────────────┘                  │ updatedAt            │
        │                             └──────────────────────┘
        │ 1:Many
        ▼
┌──────────────────┐      Many:Many   ┌──────────────────┐
│      Task        │◀────────────────▶│       Tag        │
│──────────────────│   (via array     │──────────────────│
│ _id (PK)         │    of ObjectIds) │ _id (PK)         │
│ title            │                  │ name (UNIQUE)    │
│ description      │                  │ color            │
│ status (ENUM)    │                  │ createdAt        │
│ priority (ENUM)  │                  │ updatedAt        │
│ dueDate          │                  └──────────────────┘
│ user (FK → User) │
│ tags [FK → Tag]  │
│ createdAt        │
│ updatedAt        │
└──────────────────┘
```

---

## Relationship Types Demonstrated

### 1. One-to-One (1:1): User ↔ UserProfile

| Aspect | Implementation |
|--------|---------------|
| **How** | `UserProfile.user` stores an `ObjectId` ref to `User` |
| **Constraint** | `unique: true` on the `user` field prevents a second profile |
| **SQL equivalent** | `FOREIGN KEY (user_id) REFERENCES users(id) UNIQUE` |
| **Why separate?** | To explicitly demonstrate FK-style referencing. In a real MongoDB app, you *might* embed the profile inside the User document, but separation mirrors the relational approach. |

### 2. One-to-Many (1:M): User → Tasks

| Aspect | Implementation |
|--------|---------------|
| **How** | `Task.user` stores an `ObjectId` ref to `User` |
| **Direction** | The "many" side (Task) holds the FK — same as in relational DBs |
| **SQL equivalent** | `FOREIGN KEY (user_id) REFERENCES users(id)` |
| **Index** | `taskSchema.index({ user: 1 })` for fast lookups (like `CREATE INDEX`) |
| **Cascade** | Deleting a User also deletes all their Tasks (handled in controller) |

### 3. Many-to-Many (M:M): Tasks ↔ Tags

| Aspect | Implementation |
|--------|---------------|
| **How** | `Task.tags` is an **array of ObjectId refs** pointing to `Tag` documents |
| **MongoDB idiom** | No junction collection needed — the array of refs IS the join table |
| **SQL equivalent** | A `task_tags` junction table with `(task_id, tag_id)` composite PK |
| **Cleanup** | Deleting a Tag uses `$pull` to remove its ID from all Task.tags arrays |

---

## Integrity Constraints (SQL Equivalents)

Every constraint is enforced **at the database/schema level**, not just in application code.
The database is the **final source of truth**.

| Mongoose Validator | SQL Equivalent | Example in Schema |
|--------------------|---------------|-------------------|
| `required: true` | `NOT NULL` | `username`, `email`, `password`, `title` |
| `unique: true` | `UNIQUE INDEX` | `username`, `email`, `Tag.name` |
| `enum: [...]` | `CHECK (col IN (...))` | `role`, `status`, `priority` |
| `min: 18` | `CHECK (age >= 18)` | `UserProfile.age` |
| `maxlength: 100` | `VARCHAR(100)` | `title`, `location` |
| `match: /regex/` | `CHECK (col ~ pattern)` | `email`, `Tag.color` |
| `default: 'value'` | `DEFAULT 'value'` | `role → 'user'`, `status → 'pending'` |

---

## Primary Keys and Foreign Keys

### Primary Keys
- MongoDB automatically generates `_id` (an `ObjectId`) for every document.
- This is equivalent to `id SERIAL PRIMARY KEY` in PostgreSQL.
- The `_id` is indexed and unique by default — no extra setup needed.

### Foreign Keys (ObjectId References)
- Mongoose `ref` fields act as FKs: `type: mongoose.Schema.Types.ObjectId, ref: 'ModelName'`
- Unlike SQL, MongoDB does **not** enforce referential integrity at the DB engine level.
- We enforce it in application code: validate the FK exists before creating, cascade deletes manually.
- Mongoose's `populate()` resolves refs at query time (equivalent to a SQL `JOIN`).

---

## Design Decisions & Trade-offs

| Decision | Rationale |
|----------|-----------|
| **Separate UserProfile collection** | Demonstrates 1:1 referencing. In production MongoDB, embedding is often preferred for data you always read together. |
| **Tags as ObjectId array on Task** | MongoDB-idiomatic M:M pattern. Avoids the overhead of a junction collection. Works well when the array size stays manageable (<100 tags per task). |
| **Schema-level validation** | Defense in depth: validates at two layers (express-validator middleware + Mongoose schema). The DB is the final gatekeeper. |
| **Manual cascade deletes** | MongoDB has no built-in `ON DELETE CASCADE`. Our controllers clean up related documents explicitly. |
| **Indexes on `user` and `status`** | Pre-creating indexes on Task mirrors SQL `CREATE INDEX` — speeds up the most common query patterns. |
