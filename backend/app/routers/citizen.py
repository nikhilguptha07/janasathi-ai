from fastapi import APIRouter, Depends, HTTPException, status
from app.core.config import Settings, get_settings
from app.core.security import AuthenticatedCitizen, require_otp_verified_citizen
from app.db.supabase_rest import SupabaseRestClient
from app.schemas.models import (
    ApplicationProgressOut,
    ApplicationProgressUpsert,
    CitizenProfileOut,
    CitizenProfileUpdate,
    SavedSchemeCreate,
    SavedSchemeOut,
)

router = APIRouter(tags=['Citizen Workspace'])


@router.get('/profile', response_model=CitizenProfileOut)
async def get_my_profile(
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> CitizenProfileOut:
    client = SupabaseRestClient(settings)
    rows = await client.select(
        'citizen_profiles',
        params={
            'select': 'id,full_name,preferred_language,state_or_ut,district,age_band,occupation,updated_at',
            'id': f'eq.{citizen.user_id}',
            'limit': '1',
        },
        user_token=citizen.access_token,
    )
    if not rows:
        created = await client.upsert(
            'citizen_profiles',
            payload={'id': citizen.user_id},
            user_token=citizen.access_token,
            on_conflict='id',
        )
        return CitizenProfileOut(**created)
    return CitizenProfileOut(**rows[0])


@router.put('/profile', response_model=CitizenProfileOut)
async def upsert_my_profile(
    payload: CitizenProfileUpdate,
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> CitizenProfileOut:
    client = SupabaseRestClient(settings)
    row = await client.upsert(
        'citizen_profiles',
        payload={
            'id': citizen.user_id,
            'full_name': payload.full_name.strip(),
            'preferred_language': payload.preferred_language,
            'state_or_ut': payload.state_or_ut.strip(),
            'district': payload.district.strip(),
            'age_band': payload.age_band.strip(),
            'occupation': payload.occupation.strip(),
        },
        user_token=citizen.access_token,
        on_conflict='id',
    )
    return CitizenProfileOut(**row)


@router.get('/saved-schemes', response_model=list[SavedSchemeOut])
async def list_saved_schemes(
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> list[SavedSchemeOut]:
    client = SupabaseRestClient(settings)
    rows = await client.select(
        'saved_schemes',
        params={
            'select': 'id,user_id,scheme_id,scheme_slug,notes,created_at',
            'user_id': f'eq.{citizen.user_id}',
            'order': 'created_at.desc',
        },
        user_token=citizen.access_token,
    )
    return [SavedSchemeOut(**row) for row in rows]


@router.post('/saved-schemes', response_model=SavedSchemeOut, status_code=status.HTTP_201_CREATED)
async def save_scheme(
    payload: SavedSchemeCreate,
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> SavedSchemeOut:
    client = SupabaseRestClient(settings)
    row = await client.upsert(
        'saved_schemes',
        payload={
            'user_id': citizen.user_id,
            'scheme_id': payload.scheme_id,
            'scheme_slug': payload.scheme_slug.strip(),
            'notes': payload.notes.strip(),
        },
        user_token=citizen.access_token,
        on_conflict='user_id,scheme_slug',
    )
    return SavedSchemeOut(**row)


@router.delete('/saved-schemes/{scheme_slug}', status_code=status.HTTP_204_NO_CONTENT)
async def delete_saved_scheme(
    scheme_slug: str,
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> None:
    client = SupabaseRestClient(settings)
    deleted_count = await client.delete(
        'saved_schemes',
        params={
            'user_id': f'eq.{citizen.user_id}',
            'scheme_slug': f'eq.{scheme_slug.strip()}',
        },
        user_token=citizen.access_token,
    )
    if deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail='Saved scheme record not found for current user.',
        )


@router.get('/progress', response_model=list[ApplicationProgressOut])
async def list_application_progress(
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> list[ApplicationProgressOut]:
    client = SupabaseRestClient(settings)
    rows = await client.select(
        'application_progress',
        params={
            'select': 'id,user_id,scheme_id,scheme_slug,status,checklist_state,notes,updated_at',
            'user_id': f'eq.{citizen.user_id}',
            'order': 'updated_at.desc',
        },
        user_token=citizen.access_token,
    )
    return [ApplicationProgressOut(**row) for row in rows]


@router.put('/progress/{scheme_slug}', response_model=ApplicationProgressOut)
async def upsert_application_progress(
    scheme_slug: str,
    payload: ApplicationProgressUpsert,
    citizen: AuthenticatedCitizen = Depends(require_otp_verified_citizen),
    settings: Settings = Depends(get_settings),
) -> ApplicationProgressOut:
    client = SupabaseRestClient(settings)
    row = await client.upsert(
        'application_progress',
        payload={
            'user_id': citizen.user_id,
            'scheme_id': payload.scheme_id,
            'scheme_slug': scheme_slug.strip(),
            'status': payload.status,
            'checklist_state': payload.checklist_state,
            'notes': payload.notes.strip(),
        },
        user_token=citizen.access_token,
        on_conflict='user_id,scheme_slug',
    )
    return ApplicationProgressOut(**row)
