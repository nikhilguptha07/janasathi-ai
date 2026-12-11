from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.routers import citizen, eligibility, health, schemes


def create_app() -> FastAPI:
    settings = get_settings()

    application = FastAPI(
        title='JANASATHI AI API',
        description='Phase 3 Backend — Verified Scheme Discovery, Deterministic Eligibility Engine, and RLS-Isolated Citizen Workspace.',
        version='0.3.0',
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allow_headers=['Authorization', 'Content-Type'],
    )

    application.include_router(health.router, prefix='/api/v1')
    application.include_router(schemes.router, prefix='/api/v1')
    application.include_router(eligibility.router, prefix='/api/v1')
    application.include_router(citizen.router, prefix='/api/v1')

    return application


app = create_app()
