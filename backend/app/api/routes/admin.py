# backend/app/api/routes/admin.py

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from app.db.postgres import get_db, Employee, AccessLog, Admin
from app.api.routes.auth import get_current_admin
from app.config import settings
from app.services.enrollment_service import delete_employee_completely

router = APIRouter(prefix="/api/admin", tags=["admin"])


# ── Pydantic Schemas ──
class EmployeeCreate(BaseModel):
    name: str
    code: str
    department: Optional[str] = None


class EmployeeUpdate(BaseModel):
    name: Optional[str]      = None
    department: Optional[str] = None
    is_active: Optional[bool] = None


class AdminCreate(BaseModel):
    username: str
    password: str


# ── Admin accounts ──
@router.get("/admins")
def list_admins(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    admins = db.query(Admin).order_by(Admin.created_at.asc()).all()
    return [
        {
            "id": str(a.id),
            "username": a.username,
            "is_active": a.is_active,
            "created_at": str(a.created_at),
            "is_self": str(a.id) == str(current_admin.id),
        }
        for a in admins
    ]


@router.post("/admins")
def create_admin(
    body: AdminCreate,
    db: Session = Depends(get_db),
    _current_admin: Admin = Depends(get_current_admin),
):
    username = body.username.strip()
    if len(username) < 3:
        raise HTTPException(400, "Tên đăng nhập phải có ít nhất 3 ký tự")
    if len(body.password) < 6:
        raise HTTPException(400, "Mật khẩu phải có ít nhất 6 ký tự")

    existing = db.query(Admin).filter(Admin.username == username).first()
    if existing:
        raise HTTPException(400, f"Tài khoản '{username}' đã tồn tại")

    admin = Admin(username=username)
    admin.set_password(body.password)
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return {
        "success": True,
        "id": str(admin.id),
        "username": admin.username,
    }


@router.delete("/admins/{admin_id}")
def delete_admin(
    admin_id: str,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    if str(current_admin.id) == admin_id:
        raise HTTPException(400, "Không thể xóa tài khoản đang đăng nhập")

    admin = db.query(Admin).filter(Admin.id == admin_id).first()
    if not admin:
        raise HTTPException(404, "Không tìm thấy tài khoản admin")

    total = db.query(Admin).count()
    if total <= 1:
        raise HTTPException(400, "Phải giữ ít nhất một tài khoản admin")

    db.delete(admin)
    db.commit()
    return {"success": True, "message": f"Đã xóa tài khoản {admin.username}"}


# ── Employee CRUD ──
@router.get("/employees")
def list_employees(
    db: Session = Depends(get_db),
    _           = Depends(get_current_admin)
):
    employees = db.query(Employee).all()
    return [
        {
            "id":         str(e.id),
            "name":       e.name,
            "code":       e.code,
            "department": e.department,
            "is_active":  e.is_active,
            "created_at": str(e.created_at)
        }
        for e in employees
    ]


@router.post("/employees")
def create_employee(
    body: EmployeeCreate,
    db: Session = Depends(get_db),
    _           = Depends(get_current_admin)
):
    existing = db.query(Employee).filter(Employee.code == body.code).first()
    if existing:
        raise HTTPException(400, f"Mã nhân viên {body.code} đã tồn tại")

    employee = Employee(
        name=body.name,
        code=body.code,
        department=body.department
    )
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return {"success": True, "id": str(employee.id)}


@router.put("/employees/{employee_id}")
def update_employee(
    employee_id: str,
    body: EmployeeUpdate,
    db: Session = Depends(get_db),
    _           = Depends(get_current_admin)
):
    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()
    if not employee:
        raise HTTPException(404, "Không tìm thấy nhân viên")

    if body.name is not None:
        employee.name = body.name
    if body.department is not None:
        employee.department = body.department
    if body.is_active is not None:
        employee.is_active = body.is_active

    db.commit()
    return {"success": True, "message": "Cập nhật thành công"}


@router.delete("/employees/{employee_id}")
def delete_employee(
    employee_id: str,
    db: Session = Depends(get_db),
    _           = Depends(get_current_admin)
):
    employee = db.query(Employee).filter(
        Employee.id == employee_id
    ).first()
    if not employee:
        raise HTTPException(404, "Không tìm thấy nhân viên")

    emp_code = employee.code
    emp_name = employee.name
    delete_employee_completely(emp_code, db)
    return {
        "success": True,
        "message": f"Đã xóa nhân viên {emp_name}",
        "deleted": {"emp_code": emp_code, "name": emp_name},
    }


# ── Access Logs ──
@router.get("/logs")
def get_logs(
    limit: int          = 50,
    person_id: str      = None,
    db: Session         = Depends(get_db),
    _                   = Depends(get_current_admin)
):
    query = db.query(AccessLog).order_by(AccessLog.created_at.desc())
    if person_id:
        query = query.filter(AccessLog.person_id == person_id)

    rows = query.limit(limit).all()
    return [
        {
            "id":             str(l.id),
            "person_id":      str(l.person_id) if l.person_id else None,
            "employee_code":  l.employee_code,
            "employee_name":  l.employee_name,
            "recognized":     l.recognized,
            "confidence":     l.confidence,
            "camera_id":      l.camera_id,
            "access_granted": l.access_granted,
            "snapshot_key":   l.snapshot_key,
            "created_at":     str(l.created_at)
        }
        for l in rows
    ]


# ── Settings ──
class SystemSettings(BaseModel):
    ai_threshold:     Optional[float] = None
    liveness_enabled: Optional[bool]  = None


@router.get("/settings")
def get_settings(_ = Depends(get_current_admin)):
    return {
        "ai_threshold": settings.ai_threshold,
        "liveness_enabled": settings.liveness_enabled
    }


@router.put("/settings")
def update_settings(
    body: SystemSettings,
    _ = Depends(get_current_admin)
):
    from app.config import settings
    if body.ai_threshold is not None:
        settings.ai_threshold = body.ai_threshold
    if body.liveness_enabled is not None:
        settings.liveness_enabled = body.liveness_enabled
    return {"success": True, "message": "Cập nhật cấu hình thành công"}