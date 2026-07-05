# backend/src/db.py
import os
from collections.abc import Generator

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./backend/app.db")

connect_args = {}
if DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_upload_columns() -> None:
    inspector = inspect(engine)
    if "papers" not in inspector.get_table_names():
        return

    columns = {column["name"] for column in inspector.get_columns("papers")}
    statements: list[str] = []

    if "normalized_filename" not in columns:
        statements.append(
            "ALTER TABLE papers ADD COLUMN normalized_filename VARCHAR(512)"
        )
    if "content_hash" not in columns:
        statements.append("ALTER TABLE papers ADD COLUMN content_hash VARCHAR(64)")

    with engine.begin() as connection:
        for statement in statements:
            connection.execute(text(statement))

        if "normalized_filename" not in columns:
            connection.execute(
                text(
                    """
                    UPDATE papers
                    SET normalized_filename = lower(trim(original_filename))
                    WHERE normalized_filename IS NULL
                      AND original_filename IS NOT NULL
                    """
                )
            )
