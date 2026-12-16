from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.routers import assistant, auth_otp, citizen, documents, eligibility, health, schemes


def create_app() -> FastAPI:
    settings = get_settings()

    application = FastAPI(
        title='JANASATHI AI API',
        description='Phase 5 Backend — Document Intelligence, Application Readiness Engine, Multilingual RAG Assistant, and RLS Citizen Workspace.',
        version='0.5.0',
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allow_headers=['Authorization', 'Content-Type'],
    )

    application.include_router(health.router, prefix='/api/v1')
    application.include_router(auth_otp.router, prefix='/api/v1')
    application.include_router(schemes.router, prefix='/api/v1')
    application.include_router(eligibility.router, prefix='/api/v1')
    application.include_router(citizen.router, prefix='/api/v1')
    application.include_router(assistant.router, prefix='/api/v1')
    application.include_router(documents.router, prefix='/api/v1')

    return application


app = create_app()
