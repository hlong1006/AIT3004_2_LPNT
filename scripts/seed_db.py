from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.db.postgres import Admin, Base, Employee, SessionLocal, engine  # noqa: E402  # type: ignore[reportMissingImports]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        admin = db.query(Admin).filter(Admin.username == "admin").first()
        if not admin:
            admin = Admin(username="admin")
            admin.set_password("admin123")
            db.add(admin)

        sample_employees = [
            ("Nguyen Van A", "EMP001", "HR"),
            ("Tran Thi B", "EMP002", "Finance"),
            ("Le Van C", "EMP003", "IT"),
            ("Pham Thi D", "EMP004", "Operations"),
        ]
        for name, code, department in sample_employees:
            existing = db.query(Employee).filter(Employee.code == code).first()
            if existing:
                continue
            db.add(Employee(name=name, code=code, department=department))

        db.commit()
        print("Seed data created successfully.")
        print("Admin login: admin / admin123")
    finally:
        db.close()


if __name__ == "__main__":
    seed()