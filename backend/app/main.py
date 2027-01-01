from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from app.api.routes.users import router as users_router
from app.core.config import settings
from app.db.database import engine
from app.api.routes.auth import router as auth_router
from app.api.routes.departments import router as departments_router
from app.api.routes.complaints import router as complaints_router
from app.api.routes.requisitions import router as requisitions_router
from app.api.routes.bookings import router as bookings_router
from app.api.routes.staff_requests import router as staff_requests_router
from app.api.routes.events import router as events_router
from app.api.routes.notifications import router as notifications_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.analytics import router as analytics_router
from app.api.routes.approvals import router as approvals_router
from app.api.routes import admissions
from app.api.routes.admission_chatbot import router as admission_chatbot_router

from app.services.pending_automation import (
    start_pending_scheduler,
    stop_pending_scheduler,
)
@asynccontextmanager
async def lifespan(app: FastAPI):
    start_pending_scheduler()
    yield
    stop_pending_scheduler()
app = FastAPI(
    title="Smart Campus Management System",
    description="Backend API for Smart Campus Management",
    version="1.0.0",
    lifespan=lifespan,
)
app.include_router(staff_requests_router)
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(departments_router)
app.include_router(bookings_router)
app.include_router(complaints_router)
app.include_router(requisitions_router)
app.include_router(events_router)
app.include_router(notifications_router)
app.include_router(dashboard_router)
app.include_router(analytics_router)
app.include_router(approvals_router)
app.include_router(admissions.router, prefix="/api/v1")
app.include_router(admission_chatbot_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "Smart Campus API is running",
        "version": "1.0.0"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


@app.get("/health/db")
def database_health_check():
    try:
        with engine.connect() as connection:
            database_name = connection.execute(
                text("SELECT DATABASE()")
            ).scalar_one()

        return {
            "status": "connected",
            "database": database_name
        }

    except SQLAlchemyError:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed. Check backend configuration."
        )
