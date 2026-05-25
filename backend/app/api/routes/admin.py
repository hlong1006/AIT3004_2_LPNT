# backend/app/api/routes/admin.py

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from app.db.postgres import get_db, Employee, AccessLog, Admin
from app.api.routes.auth import get_current_admin, require_super_admin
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


class AdminResetPassword(BaseModel):
    new_password: str


# ── Admin accounts ──
@router.get("/admins")
def list_admins(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(require_super_admin),
):
    admins = db.query(Admin).order_by(Admin.created_at.asc()).all()
    return [
        {
            "id": str(a.id),
            "username": a.username,
            "role": getattr(a, 'role', 'admin'),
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
    _current_admin: Admin = Depends(require_super_admin),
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


@router.post("/admins/{admin_id}/reset-password")
def reset_admin_password(
    admin_id: str,
    body: AdminResetPassword,
    db: Session = Depends(get_db),
    _current_admin: Admin = Depends(require_super_admin),
):
    if len(body.new_password) < 6:
        raise HTTPException(400, "Mật khẩu phải có ít nhất 6 ký tự")

    admin = db.query(Admin).filter(Admin.id == admin_id).first()
    if not admin:
        raise HTTPException(404, "Không tìm thấy tài khoản admin")

    if getattr(admin, 'role', 'admin') == 'super_admin':
        raise HTTPException(400, "Không thể reset mật khẩu tài khoản Super Admin")

    admin.set_password(body.new_password)
    db.commit()
    return {"success": True, "message": f"Đã reset mật khẩu cho {admin.username}"}


@router.delete("/admins/{admin_id}")
def delete_admin(
    admin_id: str,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(require_super_admin),
):
    if str(current_admin.id) == admin_id:
        raise HTTPException(400, "Không thể xóa tài khoản đang đăng nhập")

    admin = db.query(Admin).filter(Admin.id == admin_id).first()
    if not admin:
        raise HTTPException(404, "Không tìm thấy tài khoản admin")

    if getattr(admin, 'role', 'admin') == 'super_admin':
        raise HTTPException(400, "Không thể xóa tài khoản Super Admin")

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


# ── Stats Overview ──
@router.get("/stats/overview")
def get_stats_overview(
    db: Session = Depends(get_db),
    _  = Depends(get_current_admin),
):
    from datetime import date, timedelta, datetime as dt

    today = date.today()

    total_employees = db.query(Employee).count()

    # today's recognized check-ins
    from sqlalchemy import func, cast, Date as SADate
    checkins_today = (
        db.query(AccessLog)
        .filter(
            func.cast(AccessLog.created_at, SADate) == today,
            AccessLog.recognized == True,
        )
        .count()
    )

    # this week: Monday → today
    week_start = today - timedelta(days=today.weekday())
    checkins_this_week = (
        db.query(AccessLog)
        .filter(
            AccessLog.created_at >= dt.combine(week_start, dt.min.time()),
            AccessLog.recognized == True,
        )
        .count()
    )

    # last 7 days chart
    seven_days_ago = today - timedelta(days=6)
    rows = (
        db.query(
            func.cast(AccessLog.created_at, SADate).label("day"),
            func.count().label("cnt"),
        )
        .filter(
            AccessLog.created_at >= dt.combine(seven_days_ago, dt.min.time()),
            AccessLog.recognized == True,
        )
        .group_by(func.cast(AccessLog.created_at, SADate))
        .all()
    )
    counts_by_date = {str(r.day): r.cnt for r in rows}
    checkins_last_7_days = [
        {"date": str(seven_days_ago + timedelta(days=i)),
         "count": counts_by_date.get(str(seven_days_ago + timedelta(days=i)), 0)}
        for i in range(7)
    ]

    return {
        "total_employees": total_employees,
        "checkins_today": checkins_today,
        "checkins_this_week": checkins_this_week,
        "checkins_last_7_days": checkins_last_7_days,
    }


# ── Stats: checkins by date range ──
@router.get("/stats/checkins-range")
def get_checkins_range(
    start_date: str,
    end_date: str,
    db: Session = Depends(get_db),
    _  = Depends(get_current_admin),
):
    from datetime import date, timedelta, datetime as dt
    from sqlalchemy import func, cast, Date as SADate

    try:
        start = date.fromisoformat(start_date)
        end   = date.fromisoformat(end_date)
    except ValueError:
        raise HTTPException(400, "Ngày không hợp lệ, dùng định dạng YYYY-MM-DD")

    if (end - start).days > 31:
        raise HTTPException(400, "Khoảng ngày tối đa 31 ngày")
    if start > end:
        raise HTTPException(400, "start_date phải nhỏ hơn hoặc bằng end_date")

    rows = (
        db.query(
            func.cast(AccessLog.created_at, SADate).label("day"),
            func.count().label("cnt"),
        )
        .filter(
            AccessLog.created_at >= dt.combine(start, dt.min.time()),
            AccessLog.created_at <= dt.combine(end, dt.max.time()),
            AccessLog.recognized == True,
        )
        .group_by(func.cast(AccessLog.created_at, SADate))
        .all()
    )
    counts_by_date = {str(r.day): r.cnt for r in rows}
    total_days = (end - start).days + 1
    return [
        {"date": str(start + timedelta(days=i)),
         "count": counts_by_date.get(str(start + timedelta(days=i)), 0)}
        for i in range(total_days)
    ]


# ── Stats: employees who checked in on a given date ──
@router.get("/stats/checkins-by-date")
def get_checkins_by_date(
    date: Optional[str] = None,
    db: Session = Depends(get_db),
    _  = Depends(get_current_admin),
):
    from datetime import date as date_type, datetime as dt
    from sqlalchemy import func, cast, Date as SADate

    if date:
        try:
            target = date_type.fromisoformat(date)
        except ValueError:
            raise HTTPException(400, "Ngày không hợp lệ, dùng định dạng YYYY-MM-DD")
    else:
        target = date_type.today()

    rows = (
        db.query(
            AccessLog.person_id,
            AccessLog.employee_code,
            AccessLog.employee_name,
            func.min(AccessLog.created_at).label("checkin_time"),
        )
        .filter(
            func.cast(AccessLog.created_at, SADate) == target,
            AccessLog.recognized == True,
        )
        .group_by(AccessLog.person_id, AccessLog.employee_code, AccessLog.employee_name)
        .order_by(func.min(AccessLog.created_at).asc())
        .all()
    )
    return [
        {
            "employee_id":   str(r.person_id) if r.person_id else None,
            "employee_code": r.employee_code,
            "employee_name": r.employee_name,
            "checkin_time":  r.checkin_time.strftime("%H:%M:%S") if r.checkin_time else None,
        }
        for r in rows
    ]


# ── Stats: check-ins for a given week per employee ──
@router.get("/stats/checkins-by-week")
def get_checkins_by_week(
    week_start: Optional[str] = None,
    db: Session = Depends(get_db),
    _  = Depends(get_current_admin),
):
    from datetime import date as date_type, timedelta, datetime as dt
    from sqlalchemy import func

    if week_start:
        try:
            start = date_type.fromisoformat(week_start)
        except ValueError:
            raise HTTPException(400, "Ngày không hợp lệ, dùng định dạng YYYY-MM-DD")
    else:
        today = date_type.today()
        start = today - timedelta(days=today.weekday())

    end = start + timedelta(days=6)

    rows = (
        db.query(
            AccessLog.person_id,
            AccessLog.employee_code,
            AccessLog.employee_name,
            func.count().label("checkin_count"),
        )
        .filter(
            AccessLog.created_at >= dt.combine(start, dt.min.time()),
            AccessLog.created_at <= dt.combine(end, dt.max.time()),
            AccessLog.recognized == True,
        )
        .group_by(AccessLog.person_id, AccessLog.employee_code, AccessLog.employee_name)
        .order_by(func.count().desc())
        .all()
    )
    return [
        {
            "employee_id":   str(r.person_id) if r.person_id else None,
            "employee_code": r.employee_code,
            "employee_name": r.employee_name,
            "checkin_count": r.checkin_count,
        }
        for r in rows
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