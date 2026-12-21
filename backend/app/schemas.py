from datetime import datetime
from typing import Annotated, Literal

from pydantic import (
    BaseModel, ConfigDict, EmailStr, Field, HttpUrl, StrictBool, StringConstraints, field_validator,
)


ContentType = Literal["projects", "articles", "careers"]
ContentState = Literal["draft", "published", "archived"]
SubmissionState = Literal["new", "in_review", "resolved", "archived"]
Role = Literal["admin", "editor", "recruiter", "inquiries"]
Slug = Annotated[str, StringConstraints(max_length=100, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]
Label = Annotated[str, StringConstraints(max_length=80)]
Short = Annotated[str, StringConstraints(max_length=160)]
Message = Annotated[str, StringConstraints(max_length=4000)]
Email = Annotated[EmailStr, Field(max_length=254)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    @field_validator("*", mode="before")
    @classmethod
    def reject_controls(cls, value):
        if isinstance(value, str) and any(
            (ord(ch) < 32 and ch not in "\t\r\n") or ord(ch) == 127 or 0xD800 <= ord(ch) <= 0xDFFF
            for ch in value
        ):
            raise ValueError("Text contains control characters")
        return value


class Login(Input):
    email: Email
    password: Annotated[str, StringConstraints(strip_whitespace=False, min_length=1, max_length=128)]


class Identity(BaseModel):
    email: str
    role: Role
    csrf: str


class ContentInput(Input):
    type: ContentType
    slug: Slug
    title: Annotated[str, StringConstraints(min_length=1, max_length=160)]
    summary: Annotated[str, StringConstraints(min_length=1, max_length=400)]
    body: Annotated[str, StringConstraints(min_length=1, max_length=20000)]
    category: Label = ""
    kind: Annotated[str, StringConstraints(max_length=40)] = ""
    division: Label = ""
    status: ContentState = "draft"
    demo: StrictBool = False


class PublicContent(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    slug: str
    title: str
    summary: str
    body: str
    category: str
    kind: str
    division: str
    status: ContentState
    demo: bool


class AdminContent(PublicContent):
    type: ContentType


class PublicCatalog(BaseModel):
    items: list[PublicContent]


class AdminCatalog(BaseModel):
    items: list[AdminContent]


class Intake(Input):
    email: Email
    consent: StrictBool

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.casefold()
        if len(normalized) > 254:
            raise ValueError("Email is too long")
        return normalized

    @field_validator("consent")
    @classmethod
    def require_consent(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Consent is required")
        return value


class NamedIntake(Intake):
    name: Annotated[str, StringConstraints(min_length=1, max_length=120)]
    phone: Annotated[str, StringConstraints(max_length=40)] | None = None
    country: Annotated[str, StringConstraints(max_length=100)] | None = None
    division: Annotated[str, StringConstraints(max_length=120)] | None = None
    message: Message | None = None


class Contact(NamedIntake):
    company: Short | None = None
    service: Annotated[str, StringConstraints(max_length=120)] | None = None
    subject: Short | None = None


class ProjectInquiry(Contact):
    timeline: Annotated[str, StringConstraints(max_length=120)] | None = None
    budget: Annotated[str, StringConstraints(max_length=120)] | None = None


class Talent(NamedIntake):
    experience: Annotated[str, StringConstraints(max_length=2000)] | None = None
    linkedin: HttpUrl | None = None
    portfolio: HttpUrl | None = None

    @field_validator("linkedin", "portfolio", mode="before")
    @classmethod
    def empty_link(cls, value):
        return None if isinstance(value, str) and not value.strip() else value

    @field_validator("linkedin", "portfolio")
    @classmethod
    def safe_link(cls, value: HttpUrl | None) -> HttpUrl | None:
        if value is not None and (len(str(value)) > 500 or value.username is not None or value.password is not None):
            raise ValueError("Use a link of up to 500 characters without credentials")
        return value


class JobApplication(Talent):
    jobSlug: Slug


class Newsletter(Intake):
    name: Annotated[str, StringConstraints(min_length=1, max_length=120)] | None = None


class Receipt(BaseModel):
    reference: str


class StatusInput(Input):
    status: SubmissionState


class SubmissionView(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    reference: str
    type: str
    status: SubmissionState
    created_at: datetime
    payload: dict
    attachment_id: str | None = None


class SubmissionList(BaseModel):
    items: list[SubmissionView]
