from typing import Annotated

from fastapi import APIRouter, HTTPException, Path, Request, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .catalog import Limit, Offset
from .db import begin_write
from .models import Attachment, Content, Submission, SubmissionStatusEvent, now
from .schemas import (
    AdminCatalog, AdminContent, ContentInput, ContentType, StatusInput,
    SubmissionList, SubmissionState, SubmissionView,
)
from .security import CONTENT_ACCESS, SUBMISSION_ACCESS, audit, authenticate


ROUTER = APIRouter(prefix="/admin", tags=["administration"])


def allowed(access: dict, role: str) -> tuple[str, ...]:
    if scope := access.get(role):
        return scope
    raise HTTPException(403, "Permission denied")


@ROUTER.get("/dashboard")
def dashboard(request: Request) -> dict[str, int]:
    with request.app.state.sessions() as db:
        role = authenticate(db, request).user.role
        content_scope = CONTENT_ACCESS.get(role, ())
        submission_scope = SUBMISSION_ACCESS.get(role, ())
        if not content_scope and not submission_scope:
            raise HTTPException(403, "Permission denied")
        metrics = {}
        if content_scope:
            rows = db.execute(select(Content.type, Content.status, func.count()).where(
                Content.type.in_(content_scope),
            ).group_by(Content.type, Content.status)).all()
            metrics.update({kind: 0 for kind in content_scope})
            metrics["published"] = 0
            metrics["drafts"] = 0
            for kind, status, count in rows:
                metrics[kind] += count
                if status == "published":
                    metrics["published"] += count
                if status == "draft":
                    metrics["drafts"] += count
        if submission_scope:
            rows = dict(db.execute(select(Submission.status, func.count()).where(
                Submission.type.in_(submission_scope),
            ).group_by(Submission.status)).tuples().all())
            metrics["submissions"] = sum(rows.values())
            metrics["newSubmissions"] = rows.get("new", 0)
        return metrics


@ROUTER.get("/content", response_model=AdminCatalog)
def list_content(
    request: Request,
    type: ContentType | None = None,
    limit: Limit = 50,
    offset: Offset = 0,
):
    with request.app.state.sessions() as db:
        scope = allowed(CONTENT_ACCESS, authenticate(db, request).user.role)
        if type is not None and type not in scope:
            raise HTTPException(403, "Permission denied")
        statement = select(Content).where(Content.type.in_((type,) if type else scope)).order_by(
            Content.updated_at.desc(), Content.id.desc(),
        )
        return {"items": db.scalars(statement.limit(limit).offset(offset)).all()}


def save_content(db: Session, data: ContentInput, item: Content, actor_id: int) -> Content:
    duplicate = db.scalar(select(Content.id).where(Content.type == data.type, Content.slug == data.slug))
    if duplicate is not None and item.id != duplicate:
        raise HTTPException(409, "Slug is already used in this collection")
    previous = item.status
    creating = item.id is None
    for key, value in data.model_dump().items():
        setattr(item, key, value)
    if previous != item.status:
        item.published_at = now() if item.status == "published" else None
        item.archived_at = now() if item.status == "archived" else None
    db.add(item)
    db.flush()
    audit(db, "content.created" if creating else "content.updated", actor_id, f"{item.type}:{item.id}")
    db.commit()
    return item


@ROUTER.post("/content", status_code=201, response_model=AdminContent)
def create_content(data: ContentInput, request: Request):
    with request.app.state.sessions() as db:
        begin_write(db)
        principal = authenticate(db, request, write=True)
        if data.type not in allowed(CONTENT_ACCESS, principal.user.role):
            raise HTTPException(403, "Permission denied")
        return save_content(db, data, Content(), principal.user.id)


@ROUTER.put("/content/{id}", response_model=AdminContent)
def update_content(id: Annotated[int, Path(ge=1)], data: ContentInput, request: Request):
    with request.app.state.sessions() as db:
        begin_write(db)
        principal = authenticate(db, request, write=True)
        scope = allowed(CONTENT_ACCESS, principal.user.role)
        item = db.scalar(select(Content).where(Content.id == id, Content.type.in_(scope)))
        if item is None:
            raise HTTPException(404, "Content not found")
        if data.type != item.type:
            raise HTTPException(409, "Content cannot move between collections")
        return save_content(db, data, item, principal.user.id)


def submission_view(item: Submission, attachment_id: str | None) -> SubmissionView:
    view = SubmissionView.model_validate(item)
    view.attachment_id = attachment_id
    return view


@ROUTER.get("/submissions")
def list_submissions(
    request: Request,
    status: SubmissionState | None = None,
    limit: Limit = 50,
    offset: Offset = 0,
) -> SubmissionList:
    with request.app.state.sessions() as db:
        scope = allowed(SUBMISSION_ACCESS, authenticate(db, request).user.role)
        statement = select(Submission, Attachment.id).outerjoin(Attachment).where(Submission.type.in_(scope))
        if status is not None:
            statement = statement.where(Submission.status == status)
        rows = db.execute(statement.order_by(Submission.created_at.desc(), Submission.id.desc()).limit(limit).offset(offset))
        return SubmissionList(items=[submission_view(item, attachment_id) for item, attachment_id in rows])


@ROUTER.patch("/submissions/{id}")
def update_submission(id: Annotated[int, Path(ge=1)], data: StatusInput, request: Request) -> SubmissionView:
    with request.app.state.sessions() as db:
        begin_write(db)
        principal = authenticate(db, request, write=True)
        scope = allowed(SUBMISSION_ACCESS, principal.user.role)
        row = db.execute(select(Submission, Attachment.id).outerjoin(Attachment).where(
            Submission.id == id, Submission.type.in_(scope),
        )).one_or_none()
        if row is None:
            raise HTTPException(404, "Submission not found")
        item, attachment_id = row
        if item.status != data.status:
            item.status = data.status
            db.add(SubmissionStatusEvent(submission_id=item.id, actor_id=principal.user.id, status=data.status))
            audit(db, "submission.status_changed", principal.user.id, str(item.id))
            db.commit()
        return submission_view(item, attachment_id)


@ROUTER.get("/attachments/{id}")
def download(id: Annotated[str, Path(pattern=r"^[a-f0-9]{32}$")], request: Request) -> Response:
    with request.app.state.sessions() as db:
        begin_write(db)
        principal = authenticate(db, request)
        scope = allowed(SUBMISSION_ACCESS, principal.user.role)
        pdf = db.scalar(select(Attachment.data).join(Submission).where(
            Attachment.id == id, Submission.type.in_(scope),
        ))
        if pdf is None:
            raise HTTPException(404, "Attachment not found")
        audit(db, "attachment.downloaded", principal.user.id, id)
        db.commit()
        return Response(
            pdf, media_type="application/pdf",
            headers={"Content-Disposition": 'attachment; filename="resume.pdf"', "Content-Security-Policy": "sandbox"},
        )
