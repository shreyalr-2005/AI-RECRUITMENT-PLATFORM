import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./recruitment.db")
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)
Base = declarative_base()

def migrate_schema():
    additions = {
        "github_url": "VARCHAR(500) DEFAULT ''",
        "linkedin_url": "VARCHAR(500) DEFAULT ''",
        "portfolio_url": "VARCHAR(500) DEFAULT ''",
    }
    with engine.begin() as connection:
        columns = {column["name"] for column in inspect(connection).get_columns("candidates")}
        for name, definition in additions.items():
            if name not in columns:
                connection.execute(text(f"ALTER TABLE candidates ADD COLUMN {name} {definition}"))

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
