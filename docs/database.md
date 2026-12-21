# CIVYAN · Logical data model

The diagram is the target data model, not an inventory of implemented tables. Every edge denotes an explicit reference or join model. Operational records are separated from public content and use separate permission scopes.

```mermaid
erDiagram
    USER ||--o{ USER_ROLE : holds
    ROLE ||--o{ USER_ROLE : assigned
    ROLE ||--o{ ROLE_PERMISSION : grants
    PERMISSION ||--o{ ROLE_PERMISSION : assigned
    USER ||--o{ SESSION : authenticates
    USER ||--o{ PASSWORD_RESET : requests
    USER o|--o{ AUDIT_EVENT : acts
    DIVISION ||--o{ SERVICE_CATEGORY : groups
    SERVICE_CATEGORY ||--o{ SERVICE : classifies
    TECHNOLOGY_CATEGORY ||--o{ TECHNOLOGY : groups
    SERVICE ||--o{ SERVICE_TECHNOLOGY : uses
    TECHNOLOGY ||--o{ SERVICE_TECHNOLOGY : references
    SERVICE ||--o{ SERVICE_INDUSTRY : applies
    INDUSTRY ||--o{ SERVICE_INDUSTRY : groups
    SERVICE ||--o{ FAQ : explains
    DIVISION ||--o{ PROJECT : delivers
    PROJECT_CATEGORY ||--o{ PROJECT : classifies
    INDUSTRY o|--o{ PROJECT : contextualizes
    PROJECT ||--o{ PROJECT_TECHNOLOGY : uses
    TECHNOLOGY ||--o{ PROJECT_TECHNOLOGY : references
    PROJECT ||--o{ PROJECT_IMAGE : illustrates
    MEDIA_ASSET ||--o{ PROJECT_IMAGE : holds
    DIVISION ||--o{ RESEARCH_ITEM : investigates
    ARTICLE_CATEGORY ||--o{ ARTICLE : classifies
    ARTICLE ||--o{ ARTICLE_TAG : uses
    TAG ||--o{ ARTICLE_TAG : groups
    DIVISION ||--o{ JOB : recruits
    JOB ||--o{ APPLICATION : accepts
    APPLICATION ||--o{ APPLICATION_STATUS_HISTORY : tracks
    PRIVATE_ATTACHMENT o|--o| APPLICATION : holds_resume
    DIVISION o|--o{ SUBMISSION : receives
    SERVICE o|--o{ SUBMISSION : concerns
    USER o|--o{ SUBMISSION : assigned_to
    SUBMISSION ||--o{ INQUIRY_NOTE : tracks
    SUBMISSION ||--o{ PRIVATE_ATTACHMENT : attaches
    COMPANY_PROFILE ||--o{ SOCIAL_LINK : publishes
    COMPANY_PROFILE ||--o{ SETTING : configures
    COMPANY_PROFILE ||--o{ LEGAL_PAGE : owns
    COMPANY_PROFILE ||--o{ NAVIGATION_ITEM : presents
    COMPANY_PROFILE ||--o{ TALENT_REGISTRATION : receives
    COMPANY_PROFILE ||--o{ NEWSLETTER_SUBSCRIPTION : receives
```

In the diagram a private attachment belongs to the inquiry or application intake domain, never both. Enforce that invariant with a check constraint when these domains get separate tables. Enumerated types and states belong in schema constraints and Pydantic validators. `created_at` is written on insert; update timestamps, `published_at`, and archival timestamps have distinct semantics. Public readers can see only published, non-archived entries; applicants can apply only while the matching job is accepting applications.

## Physical boundaries

- **Reference catalog:** divisions, service categories, industries, technologies and relationships. The local MVP can load version-controlled capability briefs independently of editable content. Introduce translation/configuration migrations when catalog editing is built.
- **Editorial:** projects, articles and jobs own their slugs, summaries, metadata, bodies, categories and publication state. Controlled content type schemas can share storage initially, then migrate into separate normalized tables if administration needs diverge. Tags and assets are explicit many-to-many relationships in the target schema.
- **Operations:** intake type, reference, consent timestamp, payload, status and deduplication key. Private file content is not a public media asset. Separate notes and status history from the user's original submission. Store opt-ins independently once unsubscribe and retention controls are introduced.
- **Identity:** unique normalized email, password hash, role membership, session digest and expiry, reset-token digest and expiry. Deleting users should not erase a historical audit event. Store only event type, actor and target identifiers in audit rows.

## Migration and recovery

Create schema changes through Alembic; review SQLite batch operations before running them against existing data. Verify revisions both against a clean database and against a copy with realistic rows. Use SQLite's online backup API (do not simply copy a live `.sqlite3` file in WAL mode). For a consistent database-plus-attachment backup, stop writers first or snapshot both under one coordinated maintenance boundary. Restore to a new path, run `PRAGMA integrity_check` and `PRAGMA foreign_key_check`, verify a sample of attachment references and rehearse the application smoke tests before replacement. Treat backups as private data subject to the same retention rules. A PostgreSQL migration requires data reconciliation and application-level smoke tests, not only changing the connection URL.
