-- ============================================================================
-- JANASATHI AI — Root Official Government Portals Reference
-- Inserts only verified root Government of India portals.
-- Zero fabricated schemes or application statistics are seeded.
-- ============================================================================

INSERT INTO public.official_sources (name, portal_url, ministry_or_authority, description, is_verified)
VALUES
  (
    'National Portal of India',
    'https://www.india.gov.in/',
    'National Informatics Centre (NIC) / MeitY',
    'Central single-window access to official Government of India ministries, citizen services, and circulars.',
    true
  ),
  (
    'myScheme (MeitY)',
    'https://www.myscheme.gov.in/',
    'Ministry of Electronics & Information Technology',
    'Official national scheme discovery portal aggregating verified Central and State welfare programs.',
    true
  ),
  (
    'National Scholarship Portal',
    'https://scholarships.gov.in/',
    'Ministry of Electronics & Information Technology',
    'Official one-stop portal for Central and State Government student scholarship schemes.',
    true
  ),
  (
    'DigiLocker',
    'https://www.digilocker.gov.in/',
    'Ministry of Electronics & Information Technology',
    'Official digital document wallet providing authentic citizen certificates and identity records.',
    true
  )
ON CONFLICT (portal_url) DO NOTHING;
