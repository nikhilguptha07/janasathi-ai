from fastapi import APIRouter, Depends
from app.core.config import Settings, get_settings
from app.db.supabase_rest import SupabaseRestClient
from app.schemas.models import HealthResponse

router = APIRouter(tags=['Health'])


@router.get('/health', response_model=HealthResponse)
async def check_health(settings: Settings = Depends(get_settings)) -> HealthResponse:
    if not settings.is_supabase_configured:
        return HealthResponse(
            status='degraded',
            service='janasathi-ai-api',
            environment=settings.environment,
            supabase_configured=False,
            database_reachable=False,
            auth_configured=False,
            message='FastAPI is running. Supply SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in backend/.env to connect PostgreSQL and Auth.',
        )

    client = SupabaseRestClient(settings)
    reachable = await client.ping_database()
    return HealthResponse(
        status='ok' if reachable else 'degraded',
        service='janasathi-ai-api',
        environment=settings.environment,
        supabase_configured=True,
        database_reachable=reachable,
        auth_configured=True,
        message=(
            'FastAPI and Supabase PostgreSQL connection verified.'
            if reachable
            else 'Supabase credentials configured, but official_sources table is unreachable. Ensure SQL migrations ran.'
        ),
    )
