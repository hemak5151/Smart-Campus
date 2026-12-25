
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from app.api.routes.users import router as users_router
from app.core.config import settings
from app.db.database import engine
from app.api.routes.auth import router as auth_router
from app.api.routes.departments import router as departments_router
app = FastAPI(
    title="Smart Campus Management System",
    description="Backend API for Smart Campus Management",
    version="1.0.0"
)
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(departments_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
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
