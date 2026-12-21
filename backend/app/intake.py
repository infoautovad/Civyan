import hashlib
import io
import json
import re
import uuid
import zlib

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError
from pypdf import PdfReader
from pypdf.errors import PyPdfError
from sqlalchemy import select
from starlette.datastructures import UploadFile

from .db import begin_write
from .models import Attachment, Content, Submission, now
from .schemas import Contact, Intake, JobApplication, Newsletter, ProjectInquiry, Receipt, Talent


ROUTER = APIRouter(tags=["intake"])
MAX_PDF_BYTES = 2 * 1024 * 1024
MAX_JSON_BYTES = 96 * 1024
MAX_MULTIPART_BYTES = MAX_PDF_BYTES + MAX_JSON_BYTES
APPLICATION_SCHEMA = JobApplication.model_json_schema()
MULTIPART_SCHEMA = {
    **APPLICATION_SCHEMA,
    "properties": {
        **APPLICATION_SCHEMA["properties"],
        "consent": {"type": "string", "enum": ["true"]},
        "resume": {"type": "string", "format": "binary"},
    },
}


def persist(request: Request, kind: str, data: Intake, pdf: bytes | None = None) -> Receipt:
    if kind != "job-applications":
        request.app.state.rate.check(request, "intake", 30)
    payload = {key: value for key, value in data.model_dump(mode="json", exclude_none=True).items() if value != ""}
    identity = payload["email"] if kind == "newsletter" else payload
    fingerprint = hashlib.sha256(json.dumps(
        [kind, identity, hashlib.sha256(pdf).hexdigest() if pdf else None],
        sort_keys=True, separators=(",", ":"), ensure_ascii=True,
    ).encode()).hexdigest()

    with request.app.state.sessions() as db:
        begin_write(db)
        previous = db.scalar(select(Submission.reference).where(Submission.dedupe_key == fingerprint))
        if previous is not None:
            return Receipt(reference=previous)
        job_id = None
        if isinstance(data, JobApplication):
            job_id = db.scalar(select(Content.id).where(
                Content.type == "careers", Content.slug == data.jobSlug, Content.status == "published",
            ))
            if job_id is None:
                raise HTTPException(404, "This job is not accepting applications")
        record = Submission(
            reference=f"CIV-{uuid.uuid4().hex.upper()}", type=kind, job_id=job_id,
            payload=payload, consent_at=now(), dedupe_key=fingerprint,
        )
        db.add(record)
        db.flush()
        if pdf is not None:
            db.add(Attachment(id=uuid.uuid4().hex, submission_id=record.id, data=pdf))
        db.commit()
        return Receipt(reference=record.reference)


@ROUTER.post("/contact", status_code=201)
def contact(data: Contact, request: Request) -> Receipt:
    return persist(request, "contact", data)


@ROUTER.post("/project-inquiries", status_code=201)
def project_inquiry(data: ProjectInquiry, request: Request) -> Receipt:
    return persist(request, "project-inquiries", data)


@ROUTER.post("/talent-network", status_code=201)
def talent(data: Talent, request: Request) -> Receipt:
    return persist(request, "talent-network", data)


@ROUTER.post("/newsletter", status_code=201)
def newsletter(data: Newsletter, request: Request) -> Receipt:
    return persist(request, "newsletter", data)


def verify_pdf(pdf: bytes) -> None:
    if (
        not re.match(rb"%PDF-(?:1\.[0-7]|2\.0)[\r\n]", pdf)
        or not pdf.rstrip(b" \r\n\t").endswith(b"%%EOF")
    ):
        raise HTTPException(422, "Resume must be a valid PDF")
    try:
        reader = PdfReader(io.BytesIO(pdf), strict=True)
        if reader.is_encrypted:
            raise HTTPException(422, "Encrypted PDFs are not accepted")
        page_count = reader.root_object["/Pages"]["/Count"]
        if not isinstance(page_count, int) or not 1 <= page_count <= 200:
            raise HTTPException(422, "Resume must have between 1 and 200 PDF pages")
    except (
        PyPdfError, ValueError, TypeError, KeyError, AttributeError, IndexError,
        RecursionError, OSError, zlib.error, OverflowError,
    ) as exc:
        raise HTTPException(422, "Resume must be a valid PDF") from exc


async def parse_application(request: Request) -> tuple[JobApplication, bytes | None]:
    request.app.state.rate.check(request, "intake", 30)
    format_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    pdf = None
    try:
        if format_type == "application/json":
            data = JobApplication.model_validate_json(await request.body())
        elif format_type == "multipart/form-data":
            async with request.form(max_files=1, max_fields=16, max_part_size=8192) as form:
                fields = {}
                for key, value in form.multi_items():
                    if key == "resume":
                        if pdf is not None or not isinstance(value, UploadFile):
                            raise HTTPException(422, "Use a single resume file")
                        if not (value.filename or "").lower().endswith(".pdf") or value.content_type != "application/pdf":
                            raise HTTPException(422, "Resume must be a PDF file")
                        pdf = await value.read(MAX_PDF_BYTES + 1)
                        if len(pdf) > MAX_PDF_BYTES:
                            raise HTTPException(413, "Resume exceeds 2 MiB")
                        continue
                    if key in fields or isinstance(value, UploadFile):
                        raise HTTPException(422, "Invalid or duplicate form field")
                    fields[key] = {"true": True, "false": False}.get(value, value) if key == "consent" else value
                data = JobApplication.model_validate(fields)
        else:
            raise HTTPException(415, "Use application/json or multipart/form-data")
    except ValidationError as exc:
        raise RequestValidationError(exc.errors(include_input=False, include_context=False)) from exc
    return data, pdf


@ROUTER.post(
    "/job-applications", status_code=201,
    description="Submit JSON fields, or send the same fields as multipart text with an optional PDF field named resume.",
    openapi_extra={"requestBody": {"required": True, "content": {
        "application/json": {"schema": APPLICATION_SCHEMA},
        "multipart/form-data": {"schema": MULTIPART_SCHEMA},
    }}},
)
def apply(request: Request, application: tuple[JobApplication, bytes | None] = Depends(parse_application)) -> Receipt:
    data, pdf = application
    if pdf is not None:
        verify_pdf(pdf)
    return persist(request, "job-applications", data, pdf)
