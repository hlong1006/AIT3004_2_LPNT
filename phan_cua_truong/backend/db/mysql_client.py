import os
from datetime import date, datetime
from typing import Any

import pymysql
from pymysql.cursors import DictCursor

_DB_CONFIG: dict | None = None


def _get_config() -> dict:
    global _DB_CONFIG
    if _DB_CONFIG is None:
        _DB_CONFIG = {
            "host": os.getenv("MYSQL_HOST", "localhost"),
            "port": int(os.getenv("MYSQL_PORT", "3306")),
            "user": os.getenv("MYSQL_USER", "root"),
            "password": os.getenv("MYSQL_PASSWORD", "mypassword123"),
            "database": os.getenv("MYSQL_DATABASE", "face_recognition"),
            "charset": "utf8mb4",
            "cursorclass": DictCursor,
            "autocommit": True,
        }
    return _DB_CONFIG


def get_connection() -> pymysql.connections.Connection:
    """Mở kết nối mới (không dùng pool vì traffic thấp)."""
    return pymysql.connect(**_get_config())


# ── Persons ────────────────────────────────────────────────────────────────────

def insert_person(
    person_id: str,
    full_name: str,
    department: str | None,
    role: str | None,
) -> None:
    sql = """
        INSERT INTO persons (person_id, full_name, department, role, register_date, is_active)
        VALUES (%s, %s, %s, %s, %s, TRUE)
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, (person_id, full_name, department, role, date.today()))


def person_exists(person_id: str) -> bool:
    sql = "SELECT 1 FROM persons WHERE person_id = %s LIMIT 1"
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, (person_id,))
            return cur.fetchone() is not None


def get_person(person_id: str) -> dict | None:
    sql = "SELECT * FROM persons WHERE person_id = %s LIMIT 1"
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, (person_id,))
            return cur.fetchone()


def list_persons() -> list[dict]:
    sql = """
        SELECT person_id, full_name, department, role, register_date, is_active
        FROM persons
        ORDER BY register_date DESC
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql)
            return cur.fetchall()


# ── Recognition logs ───────────────────────────────────────────────────────────

def insert_recognition_log(
    person_id: str,
    confidence: float,
    image_url: str,
    location: str,
) -> int:
    sql = """
        INSERT INTO recognition_logs (person_id, confidence, image_url, location)
        VALUES (%s, %s, %s, %s)
    """
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute(sql, (person_id, confidence, image_url, location))
            return cur.lastrowid
