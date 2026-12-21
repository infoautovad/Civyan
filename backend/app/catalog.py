from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, Request
from sqlalchemy import or_, select

from .models import CONTENT_TYPES, Content
from .schemas import AdminCatalog, PublicCatalog, PublicContent, Slug


ROUTER = APIRouter(tags=["catalog"])
Limit = Annotated[int, Query(ge=1, le=100)]
Offset = Annotated[int, Query(ge=0, le=10000)]
Search = Annotated[str, Query(max_length=100)]
Filter = Annotated[str, Query(max_length=80)]


def published(*, collection=None, q=None, category=None, kind=None, division=None):
    statement = select(Content).where(Content.status == "published")
    if collection is not None:
        statement = statement.where(Content.type == collection)
    if q and (phrase := q.strip()):
        statement = statement.where(or_(
            Content.title.icontains(phrase, autoescape=True),
            Content.summary.icontains(phrase, autoescape=True),
            Content.body.icontains(phrase, autoescape=True),
        ))
    for column, value in ((Content.category, category), (Content.kind, kind), (Content.division, division)):
        if value is not None:
            statement = statement.where(column == value)
    return statement.order_by(Content.published_at.desc(), Content.id.desc())


def register_collection(collection: str) -> None:
    @ROUTER.get(f"/{collection}", name=f"list_{collection}", response_model=PublicCatalog)
    def list_entries(
        request: Request,
        limit: Limit = 50,
        offset: Offset = 0,
        q: Search | None = None,
        category: Filter | None = None,
        kind: Filter | None = None,
        division: Filter | None = None,
    ):
        with request.app.state.sessions() as db:
            statement = published(collection=collection, q=q, category=category, kind=kind, division=division)
            return {"items": db.scalars(statement.limit(limit).offset(offset)).all()}

    @ROUTER.get(f"/{collection}/{{slug}}", name=f"get_{collection}", response_model=PublicContent)
    def get_entry(slug: Slug, request: Request):
        with request.app.state.sessions() as db:
            content = db.scalar(published(collection=collection).where(Content.slug == slug))
            if content is None:
                raise HTTPException(404, "Published content not found")
            return content


for content_type in CONTENT_TYPES:
    register_collection(content_type)


@ROUTER.get("/search", response_model=AdminCatalog)
def search(request: Request, q: Annotated[str, Query(min_length=1, max_length=100)], limit: Limit = 20, offset: Offset = 0):
    with request.app.state.sessions() as db:
        return {"items": db.scalars(published(q=q).limit(limit).offset(offset)).all()}
