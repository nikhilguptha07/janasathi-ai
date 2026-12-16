-- ============================================================================
-- JANASATHI AI — Project Monolith 2.0 Phase 5 Migration
-- 007_phase5_verified_scholarship_expansion.sql
--
-- Expands curated verified scholarships from 9 to 25 using strictly verified
-- official sources (National Scholarship Portal, myScheme, AICTE, DST INSPIRE,
-- DEPwD, UGC, Ministry of Tribal Affairs, MSJE, and Govt of Andhra Pradesh).
-- Last verified: 2026-12-16.
--
-- Safety:
--   - Completely idempotent (ON CONFLICT DO UPDATE on official_sources & slugs).
--   - Never modifies citizen_profiles, saved_schemes, application_progress, or RLS.
--   - Intentionally excludes MoMA central Pre/Post/MCM schemes pending govt restart.
-- ============================================================================

INSERT INTO public.official_sources (name, portal_url, ministry_or_authority, description, is_verified)
VALUES
  (
    'AICTE Schemes & PG Scholarship Portal',
    'https://www.aicte-india.org/',
    'All India Council for Technical Education (Ministry of Education)',
    'Official AICTE technical scholarship circulars and PG (GATE/GPAT/CEED) portal notifications.',
    true
  ),
  (
    'DST INSPIRE Online Portal',
    'https://online-inspire.gov.in/',
    'Department of Science and Technology (DST), Govt of India',
    'Official DST portal for INSPIRE-SHE, Fellowships, and science merit endowments.',
    true
  ),
  (
    'DEPwD Disability Scholarships',
    'https://depwd.gov.in/',
    'Department of Empowerment of Persons with Disabilities, MSJE',
    'Official central portal and UDID-linked scholarship guidelines for students with benchmark disabilities (>=40%).',
    true
  ),
  (
    'UGC Scholarships & Fellowship Portal (FRG)',
    'https://www.ugc.gov.in/',
    'University Grants Commission, Ministry of Education',
    'Official UGC portal for Single Girl Child PG scholarships and Savitribai Jyotirao Phule Ph.D. fellowships.',
    true
  ),
  (
    'Ministry of Tribal Affairs Fellowship Portal',
    'https://fellowship.tribal.gov.in/',
    'Ministry of Tribal Affairs (MoTA), Govt of India',
    'Official portal for National Fellowship and Scholarship for Higher Education of ST Students (NFST / Top Class ST).',
    true
  ),
  (
    'AP GSWS Beneficiary Management Portal',
    'https://bm-sgsw.ap.gov.in/BM/',
    'Grama/Ward Sachivalayam & School Education Dept, Govt of AP',
    'Official Andhra Pradesh beneficiary validation and Thalliki Vandanam scheme tracking portal.',
    true
  )
ON CONFLICT (portal_url) DO UPDATE
SET
  name = EXCLUDED.name,
  ministry_or_authority = EXCLUDED.ministry_or_authority,
  description = EXCLUDED.description,
  is_verified = true;

-- Re-verify timestamp and clean dated cross-reference note on the 9 baseline records
UPDATE public.verified_schemes
SET last_verified_at = '2026-12-16T00:00:00Z'
WHERE slug IN (
  'ap-post-matric-rtf',
  'ap-post-matric-mtf',
  'ap-ntr-vidyonnathi',
  'central-pm-usp-csss',
  'central-aicte-pragati',
  'central-aicte-saksham',
  'central-nmms-scholarship',
  'central-pms-sc'
);

UPDATE public.verified_schemes
SET
  application_deadline = 'Unknown — state-routed Post-Matric schedule varies by State/UT portal (check scholarships.gov.in; see separate PM-YASASVI Top Class School open till 2026-12-31 & Top Class College closed 2026-12-11)',
  last_verified_at = '2026-12-16T00:00:00Z'
WHERE slug = 'central-pm-yasasvi-pms';

DO $$
DECLARE
  v_src_jnb UUID;
  v_src_nsp UUID;
  v_src_myscheme UUID;
  v_src_aicte UUID;
  v_src_ugc UUID;
  v_src_tribal UUID;
  v_src_ap_gsws UUID;
  v_scheme_id UUID;
BEGIN
  SELECT id INTO v_src_jnb FROM public.official_sources WHERE portal_url = 'https://jnanabhumi.ap.gov.in/' LIMIT 1;
  SELECT id INTO v_src_nsp FROM public.official_sources WHERE portal_url = 'https://scholarships.gov.in/' LIMIT 1;
  SELECT id INTO v_src_myscheme FROM public.official_sources WHERE portal_url = 'https://www.myscheme.gov.in/' LIMIT 1;
  SELECT id INTO v_src_aicte FROM public.official_sources WHERE portal_url = 'https://www.aicte-india.org/' LIMIT 1;
  SELECT id INTO v_src_ugc FROM public.official_sources WHERE portal_url = 'https://www.ugc.gov.in/' LIMIT 1;
  SELECT id INTO v_src_tribal FROM public.official_sources WHERE portal_url = 'https://fellowship.tribal.gov.in/' LIMIT 1;
  SELECT id INTO v_src_ap_gsws FROM public.official_sources WHERE portal_url = 'https://bm-sgsw.ap.gov.in/BM/' LIMIT 1;

  -- ==========================================================================
  -- 10. AICTE Swanath Scholarship Scheme for Students
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-aicte-swanath',
    'AICTE Swanath Scholarship Scheme (Technical Degree / Diploma)',
    'Central technical welfare scholarship supporting orphans, wards of parents who passed away due to COVID-19, and wards of martyred Armed Forces or Central Paramilitary personnel pursuing AICTE-approved Degree or Diploma programs.',
    'Education & Scholarships',
    'central',
    NULL,
    'All India Council for Technical Education (AICTE), Ministry of Education',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/aicte-ssss',
    'published',
    'Rs. 50,000 per annum lump-sum assistance via DBT for up to 4 years (Degree) or 3 years (Diploma) covering college fees, laptop, books, software, and academic equipment.',
    '2026-12-31 (NSP AY 2026-27 student applications open till 31 Dec 2026; Defective & Institute verification open till 15 Jan 2027)',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'swanath_eligible_category', 'Swanath Humanitarian Eligibility', 'eq', 'true', 'Applicant must be an orphan, ward of parent deceased due to COVID-19, ward of Armed Forces/CAPF martyred in action, or ward of critically ill/permanently incapacitated parent (>=80%).', true, 1),
    (v_scheme_id, 'education_level', 'Technical Degree / Diploma Enrollment', 'in', 'diploma_year1,diploma_lateral,ug_technical_year1,ug_technical_lateral,ug_final', 'Enrolled in regular mode Degree or Diploma technical courses (renewal requires annual promotion and institute verification).', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '800000', 'Family income from all sources must not exceed Rs. 8,00,000 per annum.', true, 3),
    (v_scheme_id, 'aicte_approved_institution', 'AICTE Institution Approval', 'eq', 'true', 'Course and institution must hold valid AICTE approval.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Scholarship', 'eq', 'true', 'Must not receive any other Central/State or AICTE scholarship concurrently.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Orphan / Parent Death / Martyrdom Certificate', 'SWANATH_STATUS_PROOF', 'District Collector / Armed Forces / Hospital Authority', 'Official documentary proof establishing Swanath eligibility category (confirm carefully without exposing raw sensitive certificates unnecessarily).', true, 1),
    (v_scheme_id, 'Annual Family Income Certificate (<= Rs. 8 Lakh)', 'INCOME_CERT', 'Competent Revenue Authority', 'Required income ceiling proof (up to Rs. 8,00,000/yr).', true, 2),
    (v_scheme_id, 'Class 10th / 12th / Diploma Qualifying Marksheets', 'QUALIFYING_MARKS', 'Education Board / Institute', 'Academic promotion & merit proof for Fresh or Renewal.', true, 3),
    (v_scheme_id, 'Admission Letter & Current Academic Fee Receipt', 'ADMISSION_FEE', 'AICTE-Approved Institution', 'Enrollment proof and institute bonafide verification.', true, 4),
    (v_scheme_id, 'NSP 14-Digit OTR & Aadhaar-Seeded Bank Passbook', 'NSP_OTR_AADHAAR', 'NSP / UIDAI / Bank', 'Student-name bank account linked for DBT.', true, 5);

  -- ==========================================================================
  -- 11. AICTE Post Graduate (PG) Scholarship (GATE / CEED / GPAT)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-aicte-pg-scholarship',
    'AICTE Post Graduate (PG) Scholarship (GATE / CEED / GPAT)',
    'Monthly postgraduate stipend supporting full-time M.E., M.Tech., M.Arch., M.Des., and M.Pharm. scholars admitted with valid GATE, CEED, or GPAT scores at AICTE-approved institutions (requires 8–10 hours/week academic or research work).',
    'Education & Scholarships',
    'central',
    NULL,
    'All India Council for Technical Education (AICTE), Ministry of Education',
    v_src_aicte,
    'https://www.aicte-india.org/schemes/students-development-schemes/pg-scholarship',
    'published',
    'Rs. 12,400 per month stipend via DBT for up to 24 months or course duration (no family income cap; part-time/sponsored/management quota excluded).',
    '2027-03-15 (AICTE AY 2026-27 student online submission open till 15 Mar 2027; Institute ID creation till 28 Feb 2027; Verification till 31 Mar 2027)',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'education_level', 'Full-Time Technical Postgraduate Program', 'in', 'pg', 'Must be admitted to a full-time AICTE-approved Master program (M.E./M.Tech/M.Arch/M.Des/M.Pharm) within approved intake.', true, 1),
    (v_scheme_id, 'gate_gpat_ceed_qualified', 'Valid GATE / GPAT / CEED Score at Admission', 'eq', 'true', 'Score must be valid at the time of admission; candidates qualifying after admission are strictly ineligible.', true, 2),
    (v_scheme_id, 'aicte_approved_institution', 'AICTE Institution Approval', 'eq', 'true', 'Department/institution must be AICTE-approved and generate a PG Portal Unique ID for the scholar.', true, 3),
    (v_scheme_id, 'not_full_time_employed', 'Non-Sponsored Regular Student Status', 'eq', 'true', 'Part-time students, sponsored employees, and management-quota admissions are ineligible.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Stipend / Scholarship', 'eq', 'true', 'Must not draw any other scholarship, fellowship, salary, or financial stipend concurrently.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Valid GATE / GPAT / CEED Score Card', 'GATE_CEED_GPAT_SCORECARD', 'NTA / IIT / Organizing Institute', 'Score card must have been valid on admission date.', true, 1),
    (v_scheme_id, 'Aadhaar & Individual General Savings Bank Passbook', 'AADHAAR_BANK', 'UIDAI / Scheduled Bank', 'Joint, minor, or no-frills accounts are rejected; must be Aadhaar-seeded in student name.', true, 2),
    (v_scheme_id, 'Admission Letter & AICTE Institute Unique ID Confirmation', 'ADMISSION_FEE', 'Admitting Institution PG Coordinator', 'Institution verifies intake eligibility on pgscholarship.aicte.gov.in.', true, 3),
    (v_scheme_id, 'Caste / OBC-NCL Certificate (<1 Year Old, if claimed)', 'CASTE_CERT', 'Competent Revenue Authority', 'Required only for SC/ST/OBC-NCL reservation claims.', false, 4),
    (v_scheme_id, 'PwD Disability Certificate (if claimed)', 'DISABILITY_CERT', 'Medical Board', 'Required only if applying under PwD category.', false, 5);

  -- ==========================================================================
  -- 12. DST INSPIRE Scholarship for Higher Education (INSPIRE-SHE)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-dst-inspire-she',
    'DST INSPIRE Scholarship for Higher Education (INSPIRE-SHE)',
    'Pure merit science scholarship encouraging top 1% Class 12 Board performers and top-10,000 national rankers (JEE/NEET) aged 17–22 to pursue B.Sc., B.S., or Integrated M.Sc. degrees in Basic and Natural Sciences.',
    'Education & Scholarships',
    'central',
    NULL,
    'Department of Science and Technology (DST), Ministry of Science & Technology',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/inspire-she',
    'published',
    'Rs. 80,000 per annum (Rs. 60,000/yr cash @ Rs. 5,000/month + Rs. 20,000/yr summer mentorship/research grant in qualifying years; no family income cap).',
    'Unknown — annual INSPIRE-SHE batch call dates are published per cycle on online-inspire.gov.in',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'age_min', 'Minimum Age', 'gte', '17', 'Applicant must be at least 17 years old at the time of application.', true, 1),
    (v_scheme_id, 'age_max', 'Maximum Age', 'lte', '22', 'Applicant must not exceed 22 years of age.', true, 2),
    (v_scheme_id, 'education_level', 'Basic & Natural Sciences UG / Integrated PG Stage', 'in', 'ug_year1,ug,ug_final,pg', 'Must pursue B.Sc., B.S., or Integrated M.Sc./M.S. in Basic & Natural Sciences (professional B.Tech/MBBS degrees are excluded).', true, 3),
    (v_scheme_id, 'inspire_merit_pathway', 'Board Top 1% / National Merit Rank & Science Subject Verification', 'text', 'Top 1% Class 12 Board marks OR Top 10,000 JEE/NEET rank OR NTSE/Olympiad/JBNSTS in Basic & Natural Sciences', 'Verify manually against DST official stream endorsement: requires enrolled subjects within notified Basic & Natural Sciences plus qualifying merit rank.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Scholarship', 'eq', 'true', 'Scholars cannot hold overlapping scholarships covering full support concurrently.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Class 12th Board Marksheet & State/Central Top-1% Eligibility Endorsement', 'CLASS12_MARKS', 'Class 12 Education Board', 'Advisory/eligibility note issued by Board or qualifying JEE/NEET rank card (within Top 10,000).', true, 1),
    (v_scheme_id, 'Principal / Registrar Performance & Natural Sciences Endorsement Form', 'INSPIRE_RANK_ENDORSEMENT', 'College / University Principal', 'Confirms full-time B.Sc./B.S./Int-M.Sc. enrollment in eligible Basic/Natural Science subjects.', true, 2),
    (v_scheme_id, 'Class 10th Marksheet (Age Proof) & SBI Bank Passbook Linked to Aadhaar', 'AADHAAR_BANK', 'Board / Bank / UIDAI', 'Used for age verification and DST DBT disbursement.', true, 3);

  -- ==========================================================================
  -- 13. Pradhan Mantri Vidyalaxmi (PM-Vidyalaxmi) Scheme
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-pm-vidyalaxmi',
    'Pradhan Mantri Vidyalaxmi (PM-Vidyalaxmi) QHEI Loan & Interest Subvention',
    'Central financial access scheme offering collateral-free, guarantor-free education loans for merit admissions in notified Quality Higher Educational Institutions (QHEIs), backed by 75% Govt credit guarantee and 3% interest subvention.',
    'Education & Scholarships',
    'central',
    NULL,
    'Department of Higher Education, Ministry of Education',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pm-vidyalaxmi',
    'published',
    'Collateral-free QHEI education loans covering fees & hostel; 75% Govt credit guarantee up to Rs. 7.5 Lakh; 3% interest subvention on loans up to Rs. 10 Lakh for family income <= Rs. 8 Lakh (or 100% under PM-USP CSIS up to Rs. 4.5 Lakh).',
    'Unknown — rolling admission-linked applications via PM-Vidyalaxmi portal; verify active cycle and QHEI list on myscheme.gov.in',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'education_level', 'Higher Education Degree Admission', 'in', 'ug_year1,ug_technical_year1,ug_technical_lateral,ug,ug_final,pg', 'Must secure merit admission into a higher education program at a designated Quality Higher Educational Institution (QHEI).', true, 1),
    (v_scheme_id, 'annual_family_income_inr', 'Interest Subvention Family Income Ceiling', 'lte', '800000', '3% interest subvention requires annual family income <= Rs. 8,00,000 (<= Rs. 4,50,000 qualifies for 100% subvention under PM-USP CSIS; collateral-free loan access in QHEIs is merit-based).', false, 2),
    (v_scheme_id, 'pm_vidyalaxmi_qhei_merit', 'Notified QHEI List & Merit Admission (Non-Management Quota)', 'text', 'Must hold merit/exam-based admission (not management quota) in Top-100 NIRF overall/domain/category QHEI, Top-200 State Govt HEI, or Central Govt HEI', 'Confirm your exact institution appears on the Ministry of Education QHEI list before relying on interest subvention slots.', true, 3);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Merit Admission Offer & Fee Structure from Notified QHEI', 'QHEI_ADMISSION_FEE', 'Notified QHEI Institution', 'Shows merit-based enrollment (management quota excluded) and official fee break-up.', true, 1),
    (v_scheme_id, 'Qualifying Entrance / Previous Board Marksheets', 'QUALIFYING_MARKS', 'Exam Board / Entrance Agency', 'Proves open competitive or merit admission pathway.', true, 2),
    (v_scheme_id, 'Valid Family Income Certificate (Required for Interest Subvention)', 'INCOME_CERT', 'Competent State Revenue Authority', 'Income <= Rs. 4.5L (CSIS 100%) or <= Rs. 8L (PM-Vidyalaxmi 3% subvention).', false, 3),
    (v_scheme_id, 'Student & Co-Applicant KYC & Bank Details', 'AADHAAR_BANK', 'UIDAI / Participating Bank', 'Submitted securely through participating PM-Vidyalaxmi bank portal only.', true, 4);

  -- ==========================================================================
  -- 14. Post-Matric Scholarship for Students with Disabilities (DEPwD)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-depwd-post-matric',
    'Post-Matric Scholarship for Students with Disabilities (DEPwD)',
    'Central scholarship administered by DEPwD for students with benchmark disabilities (>=40%, valid UDID mandatory) pursuing Class XI through Postgraduate degrees, ITIs, or Polytechnics.',
    'Accessibility & Social Security',
    'central',
    NULL,
    'Department of Empowerment of Persons with Disabilities (DEPwD), MSJE',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pmswd',
    'published',
    'Tuition/admission fee reimbursement up to Rs. 1,40,000–1,50,000/yr, maintenance allowance Rs. 1,200/month (Hosteller) or Rs. 650/month (Day Scholar), Rs. 1,500/yr books, plus Rs. 2,000–4,000/yr disability allowance.',
    '2026-12-31 (NSP AY 2026-27 student applications open till 31 Dec 2026; UDID consent mandatory on swavlambancard.gov.in; Institute verification till 15 Jan 2027)',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'disability_percent', 'Minimum Benchmark Disability', 'gte', '40', 'Must hold a valid disability of 40% or more under RPwD norms.', true, 1),
    (v_scheme_id, 'education_level', 'Post-Matric Course Enrollment', 'in', 'class_11_12,iti,polytechnic,diploma_year1,diploma_lateral,ug_year1,ug_technical_year1,ug_technical_lateral,ug,ug_final,pg', 'Pursuing recognized Class XI/XII, ITI, Polytechnic, Diploma, UG, or PG courses (renewal requires promotion and Nodal verification).', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '250000', 'Total parental/guardian annual income must not exceed Rs. 2,50,000.', true, 3),
    (v_scheme_id, 'udid_portal_consent', 'Mandatory UDID Registration & Portal Consent', 'text', 'Must hold active UDID card and grant NSP sharing consent at swavlambancard.gov.in (max 2 PwD children per parent)', 'Without UDID consent enabled on swavlambancard.gov.in, NSP blocks application submission.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Scholarship', 'eq', 'true', 'Cannot combine with another central/state post-matric scholarship or stipend.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'UDID Card & Disability Certificate (>=40%)', 'UDID_DISABILITY_CERT', 'Medical Board / DEPwD UDID Portal', 'UDID sharing consent on swavlambancard.gov.in mandatory for AY 2026-27.', true, 1),
    (v_scheme_id, 'Annual Parental Income Certificate (<= Rs. 2.5 Lakh)', 'INCOME_CERT', 'Competent Revenue Authority', 'Issued at Tahsildar/revenue office level.', true, 2),
    (v_scheme_id, 'Previous Qualifying Marksheets & Promotion Proof', 'QUALIFYING_MARKS', 'Board / Institution', 'Renewal scholars need promotion confirmation from prior year.', true, 3),
    (v_scheme_id, 'Admission Verification & Current Tuition Fee Receipt', 'ADMISSION_FEE', 'Recognized Institution', 'Mandatory for fee reimbursement computation.', true, 4),
    (v_scheme_id, 'NSP 14-Digit OTR & Aadhaar-Seeded Bank Passbook', 'NSP_OTR_AADHAAR', 'NSP / UIDAI / Bank', 'PFMS DBT account details in student name.', true, 5);

  -- ==========================================================================
  -- 15. Top Class Education for Students with Disabilities (DEPwD)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-depwd-top-class',
    'Top Class Education for Students with Disabilities (DEPwD)',
    'Central premier-institute scholarship (~300 slots) supporting students with >=40% benchmark disability pursuing Graduate or Postgraduate Degrees/Diplomas at notified Institutes of Excellence (IITs, NITs, IIMs, AIIMS, etc.).',
    'Accessibility & Social Security',
    'central',
    NULL,
    'Department of Empowerment of Persons with Disabilities (DEPwD), MSJE',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/tceswd',
    'published',
    'Full tuition & non-refundable fees (capped up to Rs. 1.90–2.00 Lakh/yr in private notified institutes), Rs. 3,000/month maintenance, Rs. 5,000/yr books, Rs. 30,000 laptop & assistive devices, plus Rs. 2,000/month special allowance.',
    '2026-12-31 (NSP AY 2026-27 student applications open till 31 Dec 2026; UDID consent mandatory; Institute verification till 15 Jan 2027)',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'disability_percent', 'Minimum Benchmark Disability', 'gte', '40', 'Valid UDID card and >=40% benchmark disability mandatory.', true, 1),
    (v_scheme_id, 'education_level', 'Graduate / PG Degree or Diploma Stage', 'in', 'diploma_year1,diploma_lateral,ug_year1,ug_technical_year1,ug_technical_lateral,ug,ug_final,pg', 'Must pursue full-time Graduate/Postgraduate Degree or Diploma courses in a DEPwD-notified Institute of Excellence.', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '800000', 'Total family/parental income must not exceed Rs. 8,00,000 per annum.', true, 3),
    (v_scheme_id, 'top_class_notified_institute', 'DEPwD Notified Institute of Excellence & UDID Consent', 'text', 'Requires confirmed admission in DEPwD notified Institute of Excellence + swavlambancard.gov.in UDID consent (~300 merit slots)', 'Institution eligibility must be verified directly against DEPwD Top Class institute list on scholarships.gov.in.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Scholarship', 'eq', 'true', 'Cannot avail another central/state scholarship simultaneously.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'UDID Card & Medical Disability Certificate (>=40%)', 'UDID_DISABILITY_CERT', 'Medical Board / UDID', 'Enable UDID consent on swavlambancard.gov.in before applying on NSP.', true, 1),
    (v_scheme_id, 'Family Income Certificate (<= Rs. 8 Lakh)', 'INCOME_CERT', 'Revenue Authority', 'Parent/guardian annual income cap Rs. 8,00,000.', true, 2),
    (v_scheme_id, 'Admission Letter & Fee Receipt (Notified Institute)', 'ADMISSION_FEE', 'Institute of Excellence', 'Verifies full-time admission and reimbursable tuition/charges.', true, 3),
    (v_scheme_id, 'Previous Qualifying Exam Marksheets', 'QUALIFYING_MARKS', 'Previous Board / University', 'Academic merit proof for ~300 annual competitive slots.', true, 4),
    (v_scheme_id, 'NSP OTR & Aadhaar-Seeded Savings Passbook', 'NSP_OTR_AADHAAR', 'NSP / UIDAI / Bank', 'Used for DBT maintenance, laptop, and fee transfers.', true, 5);

  -- ==========================================================================
  -- 16. Pre-Matric Scholarship for Students with Disabilities (Classes IX & X)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-depwd-pre-matric',
    'Pre-Matric Scholarship for Students with Disabilities (Classes IX & X)',
    'Central school scholarship by DEPwD helping students with >=40% benchmark disability complete Classes IX and X across government or recognized Central/State Board schools.',
    'Accessibility & Social Security',
    'central',
    NULL,
    'Department of Empowerment of Persons with Disabilities (DEPwD), MSJE',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pre-matric-disabilities',
    'published',
    'Rs. 800/month (Hosteller) or Rs. 500/month (Day Scholar) for 12 months, Rs. 1,000/yr book grant, plus Rs. 2,000–4,000/yr specific disability allowance.',
    'Unknown — verify active AY 2026-27 Pre-Matric window and UDID consent instructions on scholarships.gov.in',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'disability_percent', 'Minimum Benchmark Disability', 'gte', '40', 'Must hold >=40% disability certified with valid UDID.', true, 1),
    (v_scheme_id, 'education_level', 'Classes IX–X School Enrollment', 'in', 'class_9,school_9_12', 'Specifically covers full-time Classes IX and X students (students in Classes XI–XII shift to Post-Matric PwD scholarship).', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Parental / Guardian Income', 'lte', '200000', 'Total parental/guardian income from all sources must not exceed Rs. 2,00,000 per annum.', true, 3),
    (v_scheme_id, 'recognized_school_enrollment', 'Recognized School Enrollment & UDID Consent', 'text', 'Full-time student in Government school or Central/State Board recognized school + UDID consent on swavlambancard.gov.in', 'Max 2 PwD children from same parents; confirm school affiliation & Class IX–X status.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Scholarship', 'eq', 'true', 'Must not hold any other pre-matric scholarship/stipend concurrently.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'UDID Card & Benchmark Disability Certificate (>=40%)', 'UDID_DISABILITY_CERT', 'Medical Board / UDID', 'UDID consent required on swavlambancard.gov.in.', true, 1),
    (v_scheme_id, 'Parental Income Certificate (<= Rs. 2 Lakh)', 'INCOME_CERT', 'Competent Revenue Authority', 'Annual parental income <= Rs. 2,00,000.', true, 2),
    (v_scheme_id, 'Previous Class Marksheet & School Bonafide (Class IX or X)', 'SCHOOL_MARKS', 'School Principal', 'Confirms Class IX/X regular enrollment.', true, 3),
    (v_scheme_id, 'NSP OTR & Aadhaar-Linked Bank Account Details', 'NSP_OTR_AADHAAR', 'NSP / UIDAI / Bank', 'Direct benefit transfer bank verification.', true, 4);

  -- ==========================================================================
  -- 17. Central Sector Scholarship Scheme of Top Class Education for SC Students
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-top-class-sc',
    'Central Sector Scholarship of Top Class Education for SC Students',
    'Merit-oriented central scholarship covering full tuition fees and academic allowances for Scheduled Caste students admitted beyond Class XII into notified premier institutions (IITs, NITs, IIMs, AIIMS, NLUs, etc.).',
    'Education & Scholarships',
    'central',
    NULL,
    'Ministry of Social Justice & Empowerment, Government of India',
    v_src_nsp,
    'https://scholarships.gov.in/',
    'published',
    'Full tuition and non-refundable charges (subject to notified private-institute ceilings), plus academic/living allowance of Rs. 86,000 in 1st year and Rs. 41,000 annually thereafter via DBT.',
    'Closed — NSP AY 2026-27 student applications closed on 2026-12-11 (check scholarships.gov.in for institute verification status or next cycle notice)',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'social_category', 'Scheduled Caste Category', 'eq', 'SC', 'Applicant must belong to the Scheduled Caste (SC) category.', true, 1),
    (v_scheme_id, 'education_level', 'Post-12 Premier Higher Education', 'in', 'ug_year1,ug_technical_year1,ug_technical_lateral,ug,ug_final,pg', 'Admitted to full-time UG/PG/professional degree courses in notified Top Class institutions (up to 2 children per family).', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '800000', 'Total family income from all sources must not exceed Rs. 8,00,000 per annum.', true, 3),
    (v_scheme_id, 'top_class_notified_institute', 'Notified Top Class Institution & Competitive Rank', 'text', 'Requires confirmed admission in MoSJE-notified Top Class Institute (IIT/NIT/IIM/AIIMS/NLU/etc.)', 'Note: Student application window for AY 2026-27 closed 11 Dec 2026; verify next notification and institution inclusion.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Scholarship', 'eq', 'true', 'Cannot receive another central or state scholarship concurrently.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Valid Scheduled Caste (SC) Certificate', 'SC_CASTE_CERT', 'Tahsildar / Revenue Authority', 'Official community certificate.', true, 1),
    (v_scheme_id, 'Annual Family Income Certificate (<= Rs. 8 Lakh)', 'INCOME_CERT', 'Tahsildar / Revenue Authority', 'Income cap Rs. 8,00,000.', true, 2),
    (v_scheme_id, 'Notified Institute Admission & Tuition Fee Receipt', 'ADMISSION_FEE', 'Premier Institute', 'Shows enrollment in notified Top Class institution.', true, 3),
    (v_scheme_id, 'Class 12th / Qualifying Entrance Scorecard', 'QUALIFYING_MARKS', 'Board / Exam Agency', 'Merit determination proof.', true, 4),
    (v_scheme_id, 'NSP OTR & Aadhaar-Seeded Bank Passbook', 'NSP_OTR_AADHAAR', 'NSP / UIDAI / Bank', 'PFMS DBT account in student name.', true, 5);

  -- ==========================================================================
  -- 18. Post-Matric Scholarship Scheme for ST Students (MoTA)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-pms-st',
    'Post-Matric Scholarship Scheme for Scheduled Tribes (ST)',
    'Centrally sponsored scholarship administered by the Ministry of Tribal Affairs via State/UT portals covering compulsory fees and monthly maintenance allowances for ST students from Class XI through Ph.D.',
    'Education & Scholarships',
    'central',
    NULL,
    'Ministry of Tribal Affairs (MoTA), Government of India',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pmsst',
    'published',
    'Compulsory non-refundable tuition fees plus monthly maintenance allowances (~Rs. 300–1,200/month by course group and hosteller/day-scholar status) via DBT.',
    'Unknown — state-routed scheme processed via State/UT portals (e.g., Jnanabhumi in AP); check scholarships.gov.in and state welfare portal',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'social_category', 'Scheduled Tribe Category', 'eq', 'ST', 'Applicant must belong to a notified Scheduled Tribe (ST) community.', true, 1),
    (v_scheme_id, 'education_level', 'Post-Matriculation Course Stage', 'in', 'class_11_12,iti,polytechnic,diploma_year1,diploma_lateral,ug_year1,ug_technical_year1,ug_technical_lateral,ug,ug_final,pg,phd', 'Passed Class 10 and enrolled full-time in recognized Class 11/12, ITI, Polytechnic, UG, PG, or Ph.D. programs.', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Parental / Guardian Income', 'lte', '250000', 'Total parental/guardian income from all sources must not exceed Rs. 2,50,000 per annum.', true, 3),
    (v_scheme_id, 'not_full_time_employed', 'Non-Employed Student Status', 'eq', 'true', 'Full-time employed candidates are excluded.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Scholarship', 'eq', 'true', 'Not permitted to hold another post-matric scholarship simultaneously.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Scheduled Tribe (ST) Community Certificate', 'ST_CASTE_CERT', 'Competent Revenue Authority', 'Valid ST caste/tribe certificate.', true, 1),
    (v_scheme_id, 'Annual Parental Income & Domicile Certificate', 'INCOME_DOMICILE', 'Tahsildar / Revenue Authority', 'Family income <= Rs. 2,50,000.', true, 2),
    (v_scheme_id, 'Previous Exam Marksheets & Institution Admission Proof', 'MARKS_ADMISSION', 'Board & Institution', 'Marksheets and fee/admission confirmation.', true, 3),
    (v_scheme_id, 'Aadhaar Card & Aadhaar-Seeded Bank Passbook', 'AADHAAR_BANK', 'UIDAI / Bank', 'NSP OTR linked for AP/Central verification.', true, 4);

  -- ==========================================================================
  -- 19. National Fellowship and Scholarship for Higher Education of ST Students
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-nfst-st',
    'National Fellowship & Scholarship for Higher Education of ST Students (NFST)',
    'Ministry of Tribal Affairs umbrella scheme featuring two distinct tracks: National Fellowship for regular M.Phil./Ph.D. researchers, and Top Class Scholarship for ST students in notified premier UG/PG institutions.',
    'Education & Scholarships',
    'central',
    NULL,
    'Ministry of Tribal Affairs (MoTA), Government of India',
    v_src_tribal,
    'https://fellowship.tribal.gov.in/',
    'published',
    'Fellowship track: Rs. 37,000/month (JRF) & Rs. 42,000/month (SRF) + HRA/contingency grants for Ph.D.; Top Class track: tuition fees, living/mess charges & book/computer assistance in notified premier institutes.',
    'Unknown — annual NFST fellowship and Top Class ST schedules published on fellowship.tribal.gov.in and scholarships.gov.in',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'social_category', 'Scheduled Tribe Category', 'eq', 'ST', 'Applicant must belong to the Scheduled Tribe (ST) category.', true, 1),
    (v_scheme_id, 'education_level', 'Higher Education or Doctoral Research Stage', 'in', 'ug_year1,ug_technical_year1,ug_technical_lateral,ug,ug_final,pg,phd', 'Covers UG/PG degrees in notified Top Class institutions OR full-time M.Phil./Ph.D. in UGC-recognized universities.', true, 2),
    (v_scheme_id, 'top_class_notified_institute', 'Track Selection: Ph.D. Fellowship vs Top Class Notified Institute', 'text', 'Ph.D. track requires PG degree & regular M.Phil./Ph.D. registration; Top Class UG/PG track requires notified premier institute admission & applicable income threshold', 'Verify exact track rules (Fellowship on fellowship.tribal.gov.in vs Top Class Scholarship on scholarships.gov.in).', true, 3),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Fellowship / Scholarship', 'eq', 'true', 'Cannot concurrently draw another central/state fellowship or scholarship.', true, 4);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Scheduled Tribe (ST) Community Certificate', 'ST_CASTE_CERT', 'Competent Revenue Authority', 'Official ST status verification.', true, 1),
    (v_scheme_id, 'Ph.D. Registration & PG Degree OR Top Class Admission Letter', 'PHD_ENROLLMENT_DEGREE', 'Recognized University / Notified Institute', 'Matches either the NFST Research track or Top Class Scholarship track.', true, 2),
    (v_scheme_id, 'Qualifying Degree / Entrance Academic Marksheets', 'QUALIFYING_MARKS', 'Board / University', 'Required for merit ranking under both tracks.', true, 3),
    (v_scheme_id, 'Family Income Certificate (Required for Top Class Scholarship Track)', 'INCOME_CERT', 'Revenue Authority', 'Notified Top Class track applies income ceiling checks.', false, 4),
    (v_scheme_id, 'Aadhaar Card & Aadhaar-Seeded Bank Passbook', 'AADHAAR_BANK', 'UIDAI / Bank', 'PFMS DBT disbursement verification.', true, 5);

  -- ==========================================================================
  -- 20. PM-YASASVI: Top Class Education in Schools (OBC, EBC & DNT)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-pm-yasasvi-top-school',
    'PM-YASASVI Top Class Education in Schools (OBC, EBC & DNT)',
    'Central scholarship helping meritorious OBC, EBC, and DNT students in Classes IX to XII study at identified Top Class quality residential and non-residential schools.',
    'Education & Scholarships',
    'central',
    NULL,
    'Ministry of Social Justice & Empowerment, Government of India',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pm-yasasvi-top-class-school',
    'published',
    'Reimbursement of tuition, hostel, and school charges up to Rs. 75,000 per annum (Classes IX–X) and up to Rs. 1,25,000 per annum (Classes XI–XII).',
    '2026-12-31 (NSP AY 2026-27 window open up to 31 Dec 2026; verify notified Top Class School listing on scholarships.gov.in)',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'social_category', 'Target Community Category', 'in', 'OBC,EBC,DNT', 'Must belong to notified OBC, Economically Backward Class (EBC), or De-notified/Nomadic/Semi-Nomadic Tribe (DNT) community.', true, 1),
    (v_scheme_id, 'education_level', 'Classes IX–XII School Stage', 'in', 'class_9,school_9_12,class_11_12', 'Must be studying full-time in Classes IX, X, XI, or XII.', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Household Annual Income', 'lte', '250000', 'Total annual household income must not exceed Rs. 2,50,000.', true, 3),
    (v_scheme_id, 'top_class_notified_institute', 'Enrollment in MoSJE-Notified Top Class School', 'text', 'Must study in a Top Class School notified under PM-YASASVI (>=55% / selection criteria per state allocation)', 'Confirm school participation on scholarships.gov.in before submission.', true, 4);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'OBC / EBC / DNT Category Certificate', 'CASTE_CERT', 'Tahsildar / Competent Revenue Authority', 'Notified community or EBC status verification.', true, 1),
    (v_scheme_id, 'Parental Income Certificate (<= Rs. 2.5 Lakh)', 'INCOME_CERT', 'Tahsildar / Revenue Authority', 'Annual parental income ceiling Rs. 2,50,000.', true, 2),
    (v_scheme_id, 'Previous Class Promotion Marksheet & School Fee Receipt', 'SCHOOL_MARKS', 'Identified Top Class School', 'Confirms academic merit and tuition/hostel fee bill.', true, 3),
    (v_scheme_id, 'NSP OTR & Aadhaar-Linked Bank Passbook', 'NSP_OTR_AADHAAR', 'NSP / UIDAI / Bank', 'Used for DBT transfer.', true, 4);

  -- ==========================================================================
  -- 21. PM-YASASVI: Top Class College Education (OBC, EBC & DNT)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-pm-yasasvi-top-college',
    'PM-YASASVI Top Class College Education (OBC, EBC & DNT)',
    'Central premier higher-education scholarship supporting meritorious OBC, EBC, and DNT students pursuing graduate and postgraduate studies in notified Top Class colleges (IITs, IIMs, top universities).',
    'Education & Scholarships',
    'central',
    NULL,
    'Ministry of Social Justice & Empowerment, Government of India',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/tce-obc',
    'published',
    'Full tuition and non-refundable charges (capped at Rs. 2,00,000/yr in private institutions and Rs. 3,72,000/yr in private CPL flight schools) plus living & academic allowances.',
    'Closed — NSP AY 2026-27 Top Class College student window closed on 2026-12-11 (check scholarships.gov.in for next cycle)',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'social_category', 'Target Community Category', 'in', 'OBC,EBC,DNT', 'Must belong to notified OBC, EBC, or DNT category.', true, 1),
    (v_scheme_id, 'education_level', 'Higher Education Beyond Class XII', 'in', 'ug_year1,ug_technical_year1,ug_technical_lateral,ug,ug_final,pg', 'Regular full-time studies beyond Class XII in notified premier institutions.', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '250000', 'Total family income from all sources must not exceed Rs. 2,50,000 per annum.', true, 3),
    (v_scheme_id, 'top_class_notified_institute', 'Notified Top Class Premier College Admission', 'text', 'Requires confirmed admission in MoSJE-notified Top Class college/institute (Note: AY 2026-27 window closed 11 Dec 2026)', 'Confirm next AY opening and notified institution roster at scholarships.gov.in.', true, 4);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'OBC / EBC / DNT Certificate', 'CASTE_CERT', 'Tahsildar / Revenue Authority', 'Notified category certificate.', true, 1),
    (v_scheme_id, 'Original Family Income Certificate (<= Rs. 2.5 Lakh)', 'INCOME_CERT', 'Tahsildar / Revenue Authority', 'Income cap Rs. 2,50,000.', true, 2),
    (v_scheme_id, 'Premier College Admission Letter & Fee Receipt', 'ADMISSION_FEE', 'Notified College / University', 'Shows verified admission in notified institute.', true, 3),
    (v_scheme_id, 'Class 12th / Qualifying Exam Marksheets', 'QUALIFYING_MARKS', 'Board / Exam Agency', 'Required for merit ranking.', true, 4),
    (v_scheme_id, 'NSP OTR & Aadhaar-Seeded Bank Passbook', 'NSP_OTR_AADHAAR', 'NSP / UIDAI / Bank', 'PFMS DBT account.', true, 5);

  -- ==========================================================================
  -- 22. UGC Post Graduate Indira Gandhi Scholarship for Single Girl Child
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-ugc-pg-single-girl',
    'UGC Post Graduate Indira Gandhi Scholarship for Single Girl Child',
    'Central scholarship awarded by UGC supporting single girl children (no brothers; twin daughters eligible) aged up to 30 years admitted to the 1st year of full-time regular non-professional Postgraduate Master degrees.',
    'Women & Child Support',
    'central',
    NULL,
    'University Grants Commission (UGC), Ministry of Education',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pgsgc',
    'published',
    'Rs. 36,200 per annum for 2 years (full duration of a standard Master course; no family income limit).',
    'Unknown — verify active UGC Post Graduate Single Girl Child submission window on ugc.gov.in and scholarships.gov.in',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'gender', 'Applicant Gender', 'eq', 'female', 'Open exclusively to girl students.', true, 1),
    (v_scheme_id, 'single_girl_child', 'Single Girl Child Family Status', 'eq', 'true', 'Must be the only girl child in the family with no brothers (twin or fraternal daughters are eligible).', true, 2),
    (v_scheme_id, 'age_max', 'Maximum Age at PG Admission', 'lte', '30', 'Girl students must be 30 years or younger at the time of 1st-year PG admission.', true, 3),
    (v_scheme_id, 'education_level', 'First-Year Non-Professional Master Degree', 'in', 'pg', 'Must be admitted to 1st year of a regular full-time non-professional Master course (no income ceiling applies).', true, 4),
    (v_scheme_id, 'ugc_non_professional_pg_track', 'Non-Professional & Regular Campus Mode Exclusion Check', 'text', 'Distance/online courses and professional degrees (M.Tech, MBA, Law, MBBS) are excluded', 'Verify that your specific Master degree is classified by UGC as a regular non-professional postgraduate program.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Attested Single Girl Child Affidavit (Rs. 100 Stamp Paper)', 'SINGLE_GIRL_AFFIDAVIT', 'SDM / First Class Magistrate / Tahsildar', 'Parent/guardian affidavit declaring single girl child (no brothers) status.', true, 1),
    (v_scheme_id, 'First-Year Regular Non-Professional PG Admission Proof & Marksheets', 'ADMISSION_FEE', 'Recognized University / College', 'Confirms 1st-year full-time non-professional PG admission.', true, 2),
    (v_scheme_id, 'Class 10th Certificate / Birth Proof (Age <= 30)', 'QUALIFYING_MARKS', 'Education Board', 'Age verification and qualifying Bachelor marksheet.', true, 3),
    (v_scheme_id, 'Aadhaar & Student-Name Bank Passbook', 'AADHAAR_BANK', 'UIDAI / Bank', 'Used for DBT transfers.', true, 4);

  -- ==========================================================================
  -- 23. UGC Savitribai Jyotirao Phule Fellowship for Single Girl Child (SJSGC)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-ugc-sjsgc-phd',
    'UGC Savitribai Jyotirao Phule Fellowship for Single Girl Child (SJSGC)',
    'UGC doctoral research fellowship supporting single girl children enrolled full-time in recognized Ph.D. programs across Indian universities (applied via UGC FRG portal).',
    'Women & Child Support',
    'central',
    NULL,
    'University Grants Commission (UGC), Ministry of Education',
    v_src_ugc,
    'https://frg.ugc.ac.in/',
    'published',
    'Rs. 37,000/month (JRF, first 2 years) and Rs. 42,000/month (SRF, remaining tenure up to 5 years total) plus annual contingency grants via DBT.',
    'Unknown — fellowship batch windows & age cutoffs announced on frg.ugc.ac.in and ugc.gov.in',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'gender', 'Applicant Gender', 'eq', 'female', 'Open exclusively to single girl child research scholars.', true, 1),
    (v_scheme_id, 'single_girl_child', 'Single Girl Child Family Status', 'eq', 'true', 'Must be the only girl child in the family with no brothers (twin/fraternal daughters eligible).', true, 2),
    (v_scheme_id, 'education_level', 'Full-Time Ph.D. Doctoral Registration', 'in', 'phd', 'Must hold Master degree and active full-time regular Ph.D. registration.', true, 3),
    (v_scheme_id, 'ugc_sjsgc_age_and_research_track', 'SJSGC Ph.D. Age Limit & Discipline Rules', 'text', 'Check batch age cutoff (general/reserved relaxation per SJSGC call), Ph.D. guide forwarding, and discipline eligibility on frg.ugc.ac.in', 'Exact upper age limit and qualifying discipline criteria vary per UGC FRG cycle notification.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Fellowship / Salary', 'eq', 'true', 'Regular full-time Ph.D. mode without concurrent UGC/CSIR/other salary or fellowship.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Attested Single Girl Child Affidavit (Rs. 100 Stamp Paper)', 'SINGLE_GIRL_AFFIDAVIT', 'SDM / First Class Magistrate / Tahsildar', 'Duly attested single girl child family declaration.', true, 1),
    (v_scheme_id, 'Ph.D. Enrollment Confirmation & Master Degree Marksheets', 'PHD_ENROLLMENT_DEGREE', 'Recognized University Registrar / Head', 'Proves full-time Ph.D. admission and PG completion.', true, 2),
    (v_scheme_id, 'Aadhaar & Student-Name DBT Bank Passbook', 'AADHAAR_BANK', 'UIDAI / Bank', 'Aadhaar is mandatory on FRG portal for DBT.', true, 3),
    (v_scheme_id, 'Category / PwD Certificate (if claiming relaxation)', 'CASTE_CERT', 'Revenue Authority / Medical Board', 'Conditional supporting certificate.', false, 4);

  -- ==========================================================================
  -- 24. Andhra Pradesh Thalliki Vandanam Scheme
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'ap-thalliki-vandanam',
    'Andhra Pradesh Thalliki Vandanam (School & Intermediate Aid)',
    'Andhra Pradesh school education support program crediting annual assistance to mothers or legal guardians of students from Class I to Class XII (Intermediate) maintaining >=75% attendance across Government, Aided, and recognized schools.',
    'Education & Scholarships',
    'state',
    'Andhra Pradesh',
    'School Education & Grama/Ward Sachivalayam Dept, Government of Andhra Pradesh',
    v_src_ap_gsws,
    'https://bm-sgsw.ap.gov.in/BM/',
    'published',
    'Rs. 15,000 per year per eligible student (Class I–XII): Rs. 13,000 credited via DBT to mother/guardian NPCI-seeded bank account + Rs. 2,000 allocated toward school infrastructure/maintenance.',
    'Unknown — beneficiary validation lists and academic-cycle schedules managed via bm-sgsw.ap.gov.in/BM/ and Grama/Ward Sachivalayams',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'state_or_ut', 'State Domicile', 'eq', 'Andhra Pradesh', 'Student and mother/guardian must reside in Andhra Pradesh.', true, 1),
    (v_scheme_id, 'education_level', 'School / Intermediate Enrollment (Classes I–XII)', 'in', 'class_9,school_9_12,class_11_12', 'Covers Classes I through XII (including Intermediate) in Government, Aided, or recognized Private/Residential schools.', true, 2),
    (v_scheme_id, 'attendance_percent', 'Minimum Student Attendance', 'gte', '75', 'Minimum 75% school/college attendance required.', true, 3),
    (v_scheme_id, 'ap_land_within_limit', 'AP Household Land Limit', 'eq', 'true', 'Household land holdings must remain within AP welfare ceiling limits.', true, 4),
    (v_scheme_id, 'ap_no_four_wheeler', 'Four-Wheeler Ownership Exclusion', 'eq', 'true', 'No household member owns a four-wheeler (commercial livelihood exemptions per AP GO).', true, 5),
    (v_scheme_id, 'ap_no_govt_employee_or_pensioner', 'No Government Employee / Pensioner', 'eq', 'true', 'Government employees/pensioners excluded (outsource/sanitary rules per AP GO).', true, 6),
    (v_scheme_id, 'ap_no_income_tax_payee', 'Non-Taxpayer Family Rule', 'eq', 'true', 'No family member is an income-tax payee.', true, 7),
    (v_scheme_id, 'ap_household_rice_card_units', 'Rice Card, Monthly Income & Electricity (<300 Units) Check', 'text', 'Valid White Ration/Rice Card, monthly family income < Rs. 10,000 (rural) / < Rs. 12,000 (urban), and household electricity <= 300 units/month', 'Six-step household validation occurs at Village/Ward Sachivalayam on bm-sgsw.ap.gov.in/BM/.', true, 8);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Mother / Guardian & Student Aadhaar Cards', 'AADHAAR', 'UIDAI', 'Mandatory for eKYC and NPCI DBT mapping.', true, 1),
    (v_scheme_id, 'Mother / Guardian NPCI-Seeded Bank Passbook', 'BANK_PASSBOOK', 'Scheduled Bank', 'Rs. 13,000 DBT portion credits directly to mother/guardian bank account.', true, 2),
    (v_scheme_id, 'White Ration Card / Rice Card & School Enrollment Confirmation', 'RICE_CARD_SCHOOL_BONAFIDE', 'Civil Supplies Dept & School Principal', 'Verifies household card and active >=75% school attendance.', true, 3),
    (v_scheme_id, 'Electricity Meter / Six-Step Household Record (if grievance review)', 'TC_DECL', 'AP GSWS Secretariat', 'Used only during Sachivalayam grievance validation.', false, 4);

  -- ==========================================================================
  -- 25. Andhra Pradesh Overseas Education Aid (Ambedkar Overseas Vidya Nidhi / Videshi Vidya Deevena)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'ap-overseas-vidya-nidhi',
    'Andhra Pradesh Overseas Education Aid (Ambedkar Overseas Vidya Nidhi / Videshi Vidya Deevena)',
    'State higher-education grant enabling meritorious Andhra Pradesh SC, ST, BC, EBC, Kapu, and Minority students with >=60% qualifying marks to pursue PG, Ph.D., or MBBS courses at top-ranked global universities abroad.',
    'Education & Scholarships',
    'state',
    'Andhra Pradesh',
    'Social / BC / Tribal / Minority Welfare Departments, Govt of Andhra Pradesh',
    v_src_jnb,
    'https://jnanabhumi.ap.gov.in/',
    'published',
    'Foreign university tuition assistance (category/university-rank ceilings generally Rs. 10–20+ Lakh), one-way economy airfare, and visa fee reimbursement via Jnanabhumi.',
    'Unknown — periodic batch notifications and QS/THE rank bands published on jnanabhumi.ap.gov.in',
    '2026-12-16T00:00:00Z'
  )
  ON CONFLICT (slug) DO UPDATE SET
    title = EXCLUDED.title,
    summary = EXCLUDED.summary,
    category = EXCLUDED.category,
    government_level = EXCLUDED.government_level,
    state_or_ut = EXCLUDED.state_or_ut,
    ministry_name = EXCLUDED.ministry_name,
    source_id = EXCLUDED.source_id,
    official_page_url = EXCLUDED.official_page_url,
    status = EXCLUDED.status,
    benefits_summary = EXCLUDED.benefits_summary,
    application_deadline = EXCLUDED.application_deadline,
    last_verified_at = EXCLUDED.last_verified_at
  RETURNING id INTO v_scheme_id;

  DELETE FROM public.eligibility_rules WHERE scheme_id = v_scheme_id;
  INSERT INTO public.eligibility_rules (scheme_id, rule_key, rule_label, rule_operator, rule_value, description, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'state_or_ut', 'Andhra Pradesh Domicile', 'eq', 'Andhra Pradesh', 'Applicant must be an Andhra Pradesh resident.', true, 1),
    (v_scheme_id, 'social_category', 'Eligible AP Welfare Category', 'in', 'SC,ST,BC,EBC,Kapu,Minority', 'Covers SC, ST, BC, EBC, Kapu, and Minority communities per respective AP welfare department guidelines.', true, 2),
    (v_scheme_id, 'education_level', 'Foreign Master / Ph.D. Qualifying Stage', 'in', 'graduate,pg,phd', 'Must have completed qualifying Bachelor/Master degree to enter regular overseas MS/M.Tech/MBA/MBBS/Ph.D. programs.', true, 3),
    (v_scheme_id, 'previous_exam_percent', 'Qualifying Degree Marks (%)', 'gte', '60', 'Minimum 60% marks or equivalent CGPA required in qualifying exam.', true, 4),
    (v_scheme_id, 'age_max', 'Upper Age Limit', 'lte', '35', 'Must not exceed 35 years at notification cutoff.', true, 5),
    (v_scheme_id, 'annual_family_income_inr', 'Family Income Limit (Upper Category Bound)', 'lte', '800000', 'Family income ceiling is up to Rs. 8,00,000 (stricter Rs. 6,00,000 category sub-caps may apply per specific AP welfare GO).', true, 6),
    (v_scheme_id, 'overseas_university_admission', 'Top-Ranked Foreign University Offer & Test Scores', 'text', 'Requires unconditional admission letter to qualifying QS/THE top-ranked foreign university plus IELTS/TOEFL/GRE/GMAT scores and passport/visa', 'Confirm exact QS/THE rank tier and community sub-cap on jnanabhumi.ap.gov.in before applying.', true, 7);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Aadhaar Card & AP Domicile / Nativity Proof', 'AADHAAR_DOMICILE', 'UIDAI / AP Revenue Dept', 'Confirms Andhra Pradesh nativity.', true, 1),
    (v_scheme_id, 'MeeSeva Income & Community / Caste Certificate', 'INCOME_CASTE', 'Tahsildar / MeeSeva', 'Verifies community eligibility and category-specific income cap (Rs. 6–8 Lakh).', true, 2),
    (v_scheme_id, 'Unconditional Overseas University Offer Letter & IELTS/GRE/GMAT Scorecard', 'OVERSEAS_OFFER_PROFICIENCY', 'Foreign University & Testing Agency', 'Confirms eligible foreign PG/Ph.D./MBBS admission in ranked tier.', true, 3),
    (v_scheme_id, 'Qualifying Degree Marksheets (>=60%)', 'DEGREE_MARKS', 'Recognized Indian University', 'Confirms >=60% marks or equivalent grade.', true, 4),
    (v_scheme_id, 'Valid Passport, Student Visa & Bank Passbook Details', 'AADHAAR_BANK', 'Passport Office / Bank', 'Private travel/bank details verified strictly via Jnanabhumi.', true, 5);

END $$;
