-- ============================================================================
-- JANASATHI AI — Phase 3 Audited Government Schemes Migration & Seed
-- Audited against official portals on 2026-12-11:
--   * National Scholarship Portal (https://scholarships.gov.in/All-Scholarships)
--   * myScheme (https://www.myscheme.gov.in/)
--   * Ministry of Education (https://www.education.gov.in/)
--   * Jnanabhumi, Govt of Andhra Pradesh (https://jnanabhumi.ap.gov.in/)
-- Unavailable/state-varying deadlines are explicitly marked as Unknown.
-- ============================================================================

ALTER TABLE public.verified_schemes
  ADD COLUMN IF NOT EXISTS benefits_summary TEXT NOT NULL DEFAULT 'Unknown — check official portal';

ALTER TABLE public.verified_schemes
  ADD COLUMN IF NOT EXISTS application_deadline TEXT NOT NULL DEFAULT 'Unknown — check official portal';

-- Ensure Jnanabhumi official portal source exists alongside central portals
INSERT INTO public.official_sources (name, portal_url, ministry_or_authority, description, is_verified)
VALUES (
  'Jnanabhumi (Government of Andhra Pradesh)',
  'https://jnanabhumi.ap.gov.in/',
  'Social Welfare Department, Government of Andhra Pradesh',
  'Official single-window Andhra Pradesh portal for Post-Matric Scholarships (RTF/MTF) and NTR Vidyonnathi.',
  true
)
ON CONFLICT (portal_url) DO UPDATE
SET
  name = EXCLUDED.name,
  ministry_or_authority = EXCLUDED.ministry_or_authority,
  description = EXCLUDED.description,
  is_verified = true;

-- Helper block for idempotent scheme, eligibility_rules, and required_documents ingestion
DO $$
DECLARE
  v_src_jnanabhumi UUID;
  v_src_nsp UUID;
  v_src_myscheme UUID;
  v_scheme_id UUID;
BEGIN
  SELECT id INTO v_src_jnanabhumi FROM public.official_sources WHERE portal_url = 'https://jnanabhumi.ap.gov.in/' LIMIT 1;
  SELECT id INTO v_src_nsp FROM public.official_sources WHERE portal_url = 'https://scholarships.gov.in/' LIMIT 1;
  SELECT id INTO v_src_myscheme FROM public.official_sources WHERE portal_url = 'https://www.myscheme.gov.in/' LIMIT 1;

  -- ==========================================================================
  -- 1. AP Post-Matric Scholarship — RTF (Reimbursement of Tuition Fee)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'ap-post-matric-rtf',
    'Andhra Pradesh Post-Matric Scholarship — RTF (Tuition Fee Reimbursement)',
    'Reimbursement of tuition, special, exam, and approved non-refundable college fees for Andhra Pradesh students admitted under Convener Quota in recognized post-matric courses.',
    'Education & Scholarships',
    'state',
    'Andhra Pradesh',
    'Social Welfare Department, Government of Andhra Pradesh',
    v_src_jnanabhumi,
    'https://jnanabhumi.ap.gov.in/',
    'published',
    'Full tuition and approved non-refundable institutional fees reimbursed per State Government guidelines (subject to >=75% attendance and asset caps).',
    'Unknown — active AY 2026-27 notification dates not published on Jnanabhumi landing page; check jnanabhumi.ap.gov.in and college cell',
    '2026-12-11T00:00:00Z'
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
    (v_scheme_id, 'state_or_ut', 'State Domicile', 'eq', 'Andhra Pradesh', 'Applicant must be a permanent resident/domicile of Andhra Pradesh.', true, 1),
    (v_scheme_id, 'education_level', 'Post-Matric Course Level', 'in', 'iti,polytechnic,ug,pg,phd', 'Must be enrolled in ITI, Polytechnic, Degree, Engineering, Medical, PG, or Ph.D. programs.', true, 2),
    (v_scheme_id, 'ap_convener_quota', 'Convener Quota Admission', 'eq', 'true', 'Must be admitted under Convener Quota / Category-A (Management and NRI quota admissions excluded).', true, 3),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '250000', 'Total annual family income from all sources must not exceed Rs. 2,50,000.', true, 4),
    (v_scheme_id, 'social_category', 'Eligible Social / PwD Category', 'in', 'SC,ST,BC,EBC,Kapu,Minority,PwD', 'Must belong to SC, ST, BC, EBC, Kapu, Minority, or Differently-Abled (PwD >=40%) categories.', true, 5),
    (v_scheme_id, 'attendance_percent', 'Aggregate Attendance', 'gte', '75', 'Minimum 75% aggregate attendance is mandatory for fee release and renewal.', true, 6),
    (v_scheme_id, 'ap_land_within_limit', 'Agricultural Land Cap', 'eq', 'true', 'Family agricultural land must be <10 acres wet, <25 acres dry, and <25 acres combined.', true, 7),
    (v_scheme_id, 'ap_no_four_wheeler', 'Four-Wheeler Ownership Restriction', 'eq', 'true', 'No family member owns a four-wheeler (taxis, tractors, and autos used for livelihood exempt).', true, 8),
    (v_scheme_id, 'ap_urban_property_within_limit', 'Urban Property Built-Up Cap', 'eq', 'true', 'Family urban residential/commercial built-up property must be under 1,500 sq. ft.', true, 9),
    (v_scheme_id, 'ap_no_govt_employee_or_pensioner', 'Family Govt Employment Restriction', 'eq', 'true', 'No family member is a regular government employee or pensioner (sanitary workers exempt).', true, 10),
    (v_scheme_id, 'ap_no_income_tax_payee', 'Non-Taxpayer Family Rule', 'eq', 'true', 'No family member is an income-tax payee.', true, 11);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Student & Mother/Guardian Aadhaar Card', 'AADHAAR', 'UIDAI', 'Linked with active bank account for biometric/eKYC verification.', true, 1),
    (v_scheme_id, 'MeeSeva Income Certificate', 'INCOME_CERT', 'Tahsildar / MeeSeva / Village Secretariat', 'Valid state income certificate (income <= Rs. 2,50,000).', true, 2),
    (v_scheme_id, 'MeeSeva Caste / Community Certificate', 'CASTE_CERT', 'Tahsildar / MeeSeva', 'Required for SC, ST, BC, Kapu, and Minority categories.', false, 3),
    (v_scheme_id, 'White Ration Card / Rice Card', 'RICE_CARD', 'Civil Supplies Dept, AP', 'Proof of household eligibility status.', true, 4),
    (v_scheme_id, 'Qualifying Academic Marksheets & Convener Allotment / Bonafide', 'MARKS_BONAFIDE', 'Previous Board & Current Institution', 'Includes SSC/Inter/Diploma/Degree marks memos and Convener Quota allotment order.', true, 5),
    (v_scheme_id, 'Transfer Certificate (TC) & Asset Self-Declaration', 'TC_DECL', 'Previous Institution & Applicant', 'Asset, vehicle, and non-taxpayer declaration; NSP OTR mandatory for ST applicants.', true, 6);

  -- ==========================================================================
  -- 2. AP Post-Matric Scholarship — MTF (Maintenance / Hostel Allowance)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'ap-post-matric-mtf',
    'Andhra Pradesh Post-Matric Scholarship — MTF (Maintenance Allowance)',
    'Annual maintenance and boarding allowance supporting food and hostel expenses for eligible Andhra Pradesh Convener Quota post-matric students.',
    'Education & Scholarships',
    'state',
    'Andhra Pradesh',
    'Social Welfare Department, Government of Andhra Pradesh',
    v_src_jnanabhumi,
    'https://jnanabhumi.ap.gov.in/',
    'published',
    'Rs. 10,000/year (ITI), Rs. 15,000/year (Polytechnic), and Rs. 20,000/year (Degree & above) credited via DBT (typically to mother/guardian bank account).',
    'Unknown — active AY 2026-27 notification dates not published on Jnanabhumi landing page; check jnanabhumi.ap.gov.in and college cell',
    '2026-12-11T00:00:00Z'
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
    (v_scheme_id, 'state_or_ut', 'State Domicile', 'eq', 'Andhra Pradesh', 'Applicant must be a permanent resident/domicile of Andhra Pradesh.', true, 1),
    (v_scheme_id, 'education_level', 'Post-Matric Course Level', 'in', 'iti,polytechnic,ug,pg,phd', 'Enrolled in ITI, Polytechnic, Degree, Professional, PG, or Ph.D. programs in recognized institutions.', true, 2),
    (v_scheme_id, 'ap_convener_quota', 'Convener Quota Admission', 'eq', 'true', 'Must be admitted under Convener Quota / Category-A (Management and NRI quota excluded).', true, 3),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '250000', 'Total annual family income must not exceed Rs. 2,50,000.', true, 4),
    (v_scheme_id, 'social_category', 'Eligible Social / PwD Category', 'in', 'SC,ST,BC,EBC,Kapu,Minority,PwD', 'Must belong to SC, ST, BC, EBC, Kapu, Minority, or Differently-Abled (PwD >=40%) categories.', true, 5),
    (v_scheme_id, 'attendance_percent', 'Aggregate Attendance', 'gte', '75', 'Minimum 75% aggregate attendance required for maintenance allowance release.', true, 6),
    (v_scheme_id, 'ap_land_within_limit', 'Agricultural Land Cap', 'eq', 'true', 'Family agricultural land must be <10 acres wet, <25 acres dry, and <25 acres combined.', true, 7),
    (v_scheme_id, 'ap_no_four_wheeler', 'Four-Wheeler Ownership Restriction', 'eq', 'true', 'No family member owns a four-wheeler (taxis, tractors, and autos used for livelihood exempt).', true, 8),
    (v_scheme_id, 'ap_urban_property_within_limit', 'Urban Property Built-Up Cap', 'eq', 'true', 'Family urban residential/commercial built-up property must be under 1,500 sq. ft.', true, 9),
    (v_scheme_id, 'ap_no_govt_employee_or_pensioner', 'Family Govt Employment Restriction', 'eq', 'true', 'No family member is a regular government employee or pensioner (sanitary workers exempt).', true, 10),
    (v_scheme_id, 'ap_no_income_tax_payee', 'Non-Taxpayer Family Rule', 'eq', 'true', 'No family member is an income-tax payee.', true, 11);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Student & Mother Aadhaar Cards', 'AADHAAR', 'UIDAI', 'Mandatory for eKYC and Aadhaar-seeded DBT.', true, 1),
    (v_scheme_id, 'Mother / Guardian Aadhaar-Seeded Bank Passbook', 'BANK_PASSBOOK', 'Scheduled Bank', 'Maintenance allowance is routed per Jnanabhumi guidelines.', true, 2),
    (v_scheme_id, 'MeeSeva Income & Caste Certificates', 'INCOME_CASTE', 'Tahsildar / MeeSeva', 'Valid income certificate (<= Rs. 2,50,000) and community certificate where applicable.', true, 3),
    (v_scheme_id, 'White Ration Card / Rice Card', 'RICE_CARD', 'Civil Supplies Dept, AP', 'Household verification document.', true, 4),
    (v_scheme_id, 'Institution Bonafide, Convener Order & Hostel Proof', 'BONAFIDE_HOSTEL', 'College / Hostel Authority', 'Confirms active Convener Quota enrollment and hostel/day-scholar status.', true, 5);

  -- ==========================================================================
  -- 3. NTR Vidyonnathi Scheme (Andhra Pradesh)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'ap-ntr-vidyonnathi',
    'NTR Vidyonnathi Scheme (Andhra Pradesh)',
    'Free professional competitive examination coaching (including UPSC Civil Services Prelims and Mains) and financial assistance for meritorious Andhra Pradesh graduates.',
    'Education & Scholarships',
    'state',
    'Andhra Pradesh',
    'Social Welfare Department, Government of Andhra Pradesh',
    v_src_jnanabhumi,
    'https://jnanabhumi.ap.gov.in/',
    'published',
    'Sponsored coaching fees and stipend support per official Andhra Pradesh Social Welfare notifications (exact stipend and category income sub-caps vary by batch notification).',
    'Unknown — active AY 2026-27 notification dates not published on Jnanabhumi landing page; check jnanabhumi.ap.gov.in',
    '2026-12-11T00:00:00Z'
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
    (v_scheme_id, 'state_or_ut', 'State Domicile', 'eq', 'Andhra Pradesh', 'Must be a permanent resident/domicile of Andhra Pradesh.', true, 1),
    (v_scheme_id, 'age_min', 'Minimum Age', 'gte', '21', 'Minimum age is 21 years for Civil Services coaching eligibility.', true, 2),
    (v_scheme_id, 'age_max', 'Category-Aware Maximum Age', 'lte', '37', 'Upper age ceiling varies by category: 32 (Kapu/Brahmin/Minority/EBC), 35 (BC), 37 (SC/ST), and 42 (PwD >=40%).', true, 3),
    (v_scheme_id, 'education_level', 'Educational Qualification', 'in', 'ug_final,graduate,pg', 'Must hold a Bachelor degree or be in the final year of graduation from a recognized university.', true, 4),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '600000', 'Annual family income generally up to Rs. 6,00,000 ceiling (category-specific welfare notifications may prescribe stricter thresholds).', true, 5),
    (v_scheme_id, 'social_category', 'Eligible Social Category', 'in', 'SC,ST,BC,EBC,Kapu,Minority,Brahmin', 'Eligible for SC, ST, BC, Kapu, Brahmin, Minority, or EBC applicants.', true, 6),
    (v_scheme_id, 'first_time_coaching_applicant', 'First-Time Coaching Applicant', 'eq', 'true', 'Must not have previously availed NTR Vidyonnathi or similar government-funded coaching.', true, 7);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Aadhaar Card & AP Domicile Certificate', 'AADHAAR_DOMICILE', 'UIDAI / Revenue Dept', 'Verifies identity and Andhra Pradesh residency.', true, 1),
    (v_scheme_id, 'MeeSeva Income & Caste/Community Certificates', 'INCOME_CASTE', 'Tahsildar / Grama Sachivalayam', 'Confirm category-specific income threshold.', true, 2),
    (v_scheme_id, 'Bachelor Degree Certificate or Final-Year Marksheets', 'DEGREE_MARKS', 'Recognized University', 'Verifies graduation completion or final-year status.', true, 3),
    (v_scheme_id, 'Aadhaar-Seeded Bank Passbook & Passport Photo', 'BANK_PHOTO', 'Scheduled Bank', 'Used for stipend disbursement if selected.', true, 4),
    (v_scheme_id, 'Disability Certificate (PwD Applicants Only)', 'DISABILITY_CERT', 'Medical Board', 'Required only when claiming PwD age relaxation (up to 42 years).', false, 5);

  -- ==========================================================================
  -- 4. PM-USP Central Sector Scheme of Scholarships (CSSS)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-pm-usp-csss',
    'PM-USP Central Sector Scheme of Scholarship for College & University Students (CSSS)',
    'Merit-cum-means central scholarship for students above the 80th Class 12 Board percentile pursuing regular undergraduate or postgraduate degree courses (distinct Fresh and Renewal rules). Guidelines PDF: https://scholarships.gov.in/public/schemeGuidelines/CSSS_GUIDLINES_07022024_updated.pdf',
    'Education & Scholarships',
    'central',
    NULL,
    'Department of Higher Education, Ministry of Education',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pm-usp-csss',
    'published',
    'Rs. 12,000/year for first 3 years (UG) and Rs. 20,000/year for 4th-5th years of professional courses and PG studies via DBT (50% earmarked for girls).',
    '2026-12-31 (NSP AY 2026-27 open 02 Jun 2026–31 Dec 2026; Defective & Institute verification open till 15 Jan 2027)',
    '2026-12-11T00:00:00Z'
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
    (v_scheme_id, 'application_type', 'Application Type (Fresh vs Renewal)', 'in', 'fresh,renewal', 'Fresh applies to newly admitted 1st-year regular UG students; Renewal applies to continuing scholars.', true, 1),
    (v_scheme_id, 'education_level', 'Regular Degree Course Stage', 'in', 'ug_year1,ug_technical_year1,ug,ug_final,ug_technical_lateral,pg', 'Fresh requires 1st-year regular UG/integrated degree; Renewal covers continuing UG/PG study (diploma and distance courses excluded).', true, 2),
    (v_scheme_id, 'class12_percentile', 'Class 12 Board Stream Percentile (Fresh)', 'gte', '80', 'Fresh applicants must score above the 80th percentile in their Class 12 Board stream (raw marks percentage cannot substitute; verified at entry for Renewal).', true, 3),
    (v_scheme_id, 'previous_exam_percent', 'Previous Exam Marks % (Renewal)', 'gte', '50', 'Renewal applicants must score at least 50% marks in the previous annual/semester exam (not evaluated for Fresh).', true, 4),
    (v_scheme_id, 'attendance_percent', 'Attendance Percentage (Renewal)', 'gte', '75', 'Renewal applicants must maintain at least 75% attendance (not evaluated for Fresh).', true, 5),
    (v_scheme_id, 'annual_family_income_inr', 'Gross Annual Family Income', 'lte', '450000', 'Gross annual family/parental income must not exceed Rs. 4,50,000.', true, 6),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Scholarship', 'eq', 'true', 'Must not be availing benefits from any other scholarship, fee waiver, or reimbursement scheme.', true, 7);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'NSP One-Time Registration (OTR) & Aadhaar', 'NSP_OTR_AADHAAR', 'NSP / UIDAI', 'Mandatory 14-digit OTR linked with Aadhaar.', true, 1),
    (v_scheme_id, 'Class 12th Board Marksheet / Percentile Proof', 'CLASS12_MARKS', 'Recognized Education Board', 'Verifies >80th percentile cutoff in stream for Fresh awards.', true, 2),
    (v_scheme_id, 'Family Income Certificate', 'INCOME_CERT', 'Competent Revenue Authority', 'Mandatory for Fresh applicants (income <= Rs. 4.5 Lakh).', true, 3),
    (v_scheme_id, 'Latest Exam Marksheet & Attendance Record (Renewal)', 'RENEWAL_RECORDS', 'College / University', 'Confirms >=50% marks and >=75% attendance for Renewal awards.', false, 4),
    (v_scheme_id, 'Aadhaar/NPCI-Seeded Bank Passbook & College Admission Proof', 'BANK_ADMISSION', 'Bank & College', 'Student bank details and valid student ID / admission letter.', true, 5);

  -- ==========================================================================
  -- 5. AICTE Pragati Scholarship Scheme for Girl Students
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-aicte-pragati',
    'AICTE Pragati Scholarship Scheme for Girl Students',
    'Central technical education scholarship empowering girl students admitted to 1st-year or 2nd-year lateral entry Degree (myscheme.gov.in/schemes/pssfgs-td) or Diploma (myscheme.gov.in/schemes/pssfgs-tp) courses in AICTE-approved institutions.',
    'Women & Child Support',
    'central',
    NULL,
    'All India Council for Technical Education (AICTE), Ministry of Education',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pssfgs-td',
    'published',
    'Rs. 50,000 per annum lump-sum assistance via DBT for up to 4 years (Degree) or 3 years (Diploma) covering fees, books, laptop, and academic equipment (max 2 girl children/family). Guidelines: AICTE_2010_G.pdf (Degree), AICTE_2011_G.pdf (Diploma) on scholarships.gov.in.',
    '2026-12-31 (NSP AY 2026-27 Degree & Diploma open 01 Jun 2026–31 Dec 2026; Defective & Institute verification open till 15 Jan 2027)',
    '2026-12-11T00:00:00Z'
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
    (v_scheme_id, 'gender', 'Applicant Gender', 'eq', 'female', 'Only girl students are eligible (maximum of two girl children per family).', true, 1),
    (v_scheme_id, 'education_level', 'Technical Degree / Diploma Entry', 'in', 'diploma_year1,diploma_lateral,ug_technical_year1,ug_technical_lateral', 'Must be admitted to 1st year Degree/Diploma or 2nd year lateral entry in an AICTE-approved technical course.', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '800000', 'Total annual family income from all sources must not exceed Rs. 8,00,000.', true, 3),
    (v_scheme_id, 'aicte_approved_institution', 'AICTE Institution Approval', 'eq', 'true', 'College/polytechnic institution must be approved by AICTE.', true, 4);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Aadhaar Card & Aadhaar-Seeded Bank Passbook', 'AADHAAR_BANK', 'UIDAI / Bank', 'Account must be in the student name.', true, 1),
    (v_scheme_id, 'Class 10th & 12th / Diploma Marksheets', 'QUALIFYING_MARKS', 'Education Board', 'Used for AICTE merit ranking.', true, 2),
    (v_scheme_id, 'Annual Family Income Certificate', 'INCOME_CERT', 'State/UT Competent Authority', 'Annual income ceiling Rs. 8,00,000.', true, 3),
    (v_scheme_id, 'Admission Letter & Tuition Fee Receipt', 'ADMISSION_FEE', 'Admitting Authority / College', 'Includes enrollment/application ID and current year fee receipt.', true, 4),
    (v_scheme_id, 'Parents Declaration (Max Two Girl Children)', 'PARENTS_DECL', 'Parents / Guardian', 'Confirms <= 2 girl children claiming benefit in the family.', true, 5);

  -- ==========================================================================
  -- 6. AICTE Saksham Scholarship Scheme for Specially Abled Students
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-aicte-saksham',
    'AICTE Saksham Scholarship Scheme for Specially Abled Students',
    'Financial encouragement for specially abled students (>=40% disability) pursuing technical Degree (AICTE_2012_G.pdf) or Diploma (AICTE_2013_G.pdf) courses in AICTE-approved institutions.',
    'Accessibility & Social Security',
    'central',
    NULL,
    'All India Council for Technical Education (AICTE), Ministry of Education',
    v_src_nsp,
    'https://scholarships.gov.in/public/schemeGuidelines/AICTE/AICTE_2012_G.pdf',
    'published',
    'Rs. 50,000 per annum lump-sum assistance via DBT for fees, books, assistive devices, and academic expenses.',
    '2026-12-31 (NSP AY 2026-27 Degree & Diploma open 01 Jun 2026–31 Dec 2026; Defective & Institute verification open till 15 Jan 2027)',
    '2026-12-11T00:00:00Z'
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
    (v_scheme_id, 'disability_percent', 'Minimum Disability Percentage', 'gte', '40', 'Applicant must have a verified disability of not less than 40%.', true, 1),
    (v_scheme_id, 'education_level', 'Technical Degree / Diploma Entry', 'in', 'diploma_year1,diploma_lateral,ug_technical_year1,ug_technical_lateral', 'Admitted to 1st year Degree/Diploma or 2nd year lateral entry in an AICTE-approved institution.', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '800000', 'Annual family income from all sources must not exceed Rs. 8,00,000.', true, 3),
    (v_scheme_id, 'aicte_approved_institution', 'AICTE Institution Approval', 'eq', 'true', 'College/polytechnic institution must be approved by AICTE.', true, 4),
    (v_scheme_id, 'no_other_scholarship', 'No Concurrent Scholarship', 'eq', 'true', 'Must not be receiving any other Central/State or AICTE scholarship.', true, 5);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Disability Certificate (>=40%)', 'DISABILITY_CERT', 'Competent Medical Authority', 'Must specify disability >= 40%.', true, 1),
    (v_scheme_id, 'Tahsildar-Level Annual Income Certificate', 'INCOME_CERT', 'Tahsildar / Revenue Authority', 'Family income <= Rs. 8,00,000.', true, 2),
    (v_scheme_id, 'Class 10th / 12th / ITI / Diploma Marksheets', 'QUALIFYING_MARKS', 'Education Board', 'Qualifying academic proof.', true, 3),
    (v_scheme_id, 'Admission Letter & Tuition Fee Receipt', 'ADMISSION_FEE', 'Directorate of Technical Education / College', 'Admission proof and current academic fee receipt.', true, 4),
    (v_scheme_id, 'Aadhaar Card & General Savings Bank Passbook', 'AADHAAR_BANK', 'UIDAI / Bank', 'Aadhaar-seeded single-holder savings account.', true, 5);

  -- ==========================================================================
  -- 7. National Means-cum-Merit Scholarship (NMMS)
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-nmms-scholarship',
    'National Means-cum-Merit Scholarship Scheme (NMMS)',
    'Central scholarship awarded to meritorious Class IX–XII students from economically weaker sections studying in Government, Government-aided, or Local Body schools. Official guidelines PDF: NMMSSGuidelines.pdf on scholarships.gov.in.',
    'Education & Scholarships',
    'central',
    NULL,
    'Department of School Education & Literacy, Ministry of Education',
    v_src_nsp,
    'https://www.education.gov.in/en/national-means-cum-merit-scholarship-scheme-nmmss',
    'published',
    'Rs. 12,000 per annum (Rs. 1,000/month) via DBT for up to 4 years (Classes IX to XII), subject to state MAT/SAT selection and renewal marks.',
    '2026-12-31 (NSP AY 2026-27 Student Application open till 31 Dec 2026; Note: NSP Institute/Defective Verification closed 30 Nov 2026; DNO/SNO till 31 Jan 2027)',
    '2026-12-11T00:00:00Z'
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
    (v_scheme_id, 'education_level', 'School Class Stage', 'in', 'class_9,school_9_12', 'Must be studying as a regular student in Class IX (award entry) or renewing in Classes X–XII.', true, 1),
    (v_scheme_id, 'govt_or_aided_school', 'School Type Requirement', 'eq', 'true', 'Must study in a Government, Government-aided, or Local Body school (KV/JNV/Sainik/private residential schools excluded).', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Parental Income Limit', 'lte', '350000', 'Annual parental income from all sources must not exceed Rs. 3,50,000.', true, 3),
    (v_scheme_id, 'previous_exam_percent', 'Minimum Qualifying Marks', 'gte', '55', 'Minimum 55% marks in Class VII to appear for MAT/SAT test (50% for SC/ST; renewal requires 60% in Class X, 55% SC/ST).', true, 4);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'Aadhaar Card / NSP OTR & Domicile Certificate', 'AADHAAR_DOMICILE', 'UIDAI / State Authority', 'Identity and state verification.', true, 1),
    (v_scheme_id, 'Parental Income Certificate', 'INCOME_CERT', 'Competent Authority', 'Parental annual income <= Rs. 3,50,000.', true, 2),
    (v_scheme_id, 'Class VII / Previous Promotion Marksheets', 'SCHOOL_MARKS', 'School Principal / Board', 'Verifies minimum marks and clear promotion.', true, 3),
    (v_scheme_id, 'Aadhaar-Linked Bank Passbook & Caste/Disability Certificate', 'BANK_CAT', 'Bank & Competent Authority', 'Bank passbook mandatory for PFMS DBT; caste/disability if applicable.', true, 4);

  -- ==========================================================================
  -- 8. Centrally Sponsored Post-Matric Scholarship for SC Students
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-pms-sc',
    'Post-Matric Scholarship for SC Students (Centrally Sponsored)',
    'Financial assistance covering compulsory non-refundable tuition/exam fees and academic/maintenance allowances for Scheduled Caste students pursuing post-matric education.',
    'Education & Scholarships',
    'central',
    NULL,
    'Ministry of Social Justice & Empowerment, Government of India',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pmsssc',
    'published',
    'Reimbursement of compulsory non-refundable fees plus course-group academic/maintenance allowance and 10% extra Divyang provisions via DBT.',
    'Unknown — state-routed scheme not listed with a central NSP cutoff; check State Welfare Portal / jnanabhumi.ap.gov.in',
    '2026-12-11T00:00:00Z'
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
    (v_scheme_id, 'social_category', 'Caste Category', 'eq', 'SC', 'Applicant must belong to the Scheduled Caste (SC) category.', true, 1),
    (v_scheme_id, 'education_level', 'Post-Matric Course Enrollment', 'in', 'class_11_12,iti,polytechnic,diploma,ug,pg,phd', 'Passed Matriculation and enrolled in recognized Class 11/12, ITI, Polytechnic, UG, PG, or Ph.D. courses.', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Annual Family Income', 'lte', '250000', 'Total annual parental/guardian income from all sources must not exceed Rs. 2,50,000.', true, 3),
    (v_scheme_id, 'not_full_time_employed', 'Employment Status', 'eq', 'true', 'Full-time employed students are generally not eligible.', true, 4);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'SC Caste / Community Certificate', 'SC_CASTE_CERT', 'Competent Revenue Authority', 'Official Scheduled Caste certificate.', true, 1),
    (v_scheme_id, 'Tahsildar Income Certificate & Domicile Certificate', 'INCOME_DOMICILE', 'Tahsildar', 'Income <= Rs. 2,50,000.', true, 2),
    (v_scheme_id, 'Previous Qualifying Exam Marksheets & Admission Proof', 'MARKS_ADMISSION', 'Board & Institution', 'Marksheets and fee receipt / enrollment confirmation.', true, 3),
    (v_scheme_id, 'Aadhaar Card, Passport Photo & Aadhaar-Linked Bank Passbook', 'AADHAAR_BANK', 'UIDAI / Bank', 'Required for DBT disbursement.', true, 4);

  -- ==========================================================================
  -- 9. PM-YASASVI Post-Matric Scholarship for OBC, EBC and DNT Students
  -- ==========================================================================
  INSERT INTO public.verified_schemes (
    slug, title, summary, category, government_level, state_or_ut,
    ministry_name, source_id, official_page_url, status,
    benefits_summary, application_deadline, last_verified_at
  )
  VALUES (
    'central-pm-yasasvi-pms',
    'PM-YASASVI Post-Matric Scholarship for OBC, EBC and DNT Students',
    'Centrally sponsored financial assistance covering compulsory fees and living allowances for notified OBC, EBC, and DNT post-matriculation students.',
    'Education & Scholarships',
    'central',
    NULL,
    'Ministry of Social Justice & Empowerment, Government of India',
    v_src_myscheme,
    'https://www.myscheme.gov.in/schemes/pm-yasasvi-pms-obc-ebc-dnt',
    'published',
    'Compulsory non-refundable tuition/enrollment fee coverage plus maintenance allowance for hostellers and day-scholars via DBT.',
    'Unknown — state-routed Post-Matric schedule varies by State/UT portal (Note: central NSP Top Class College closes 11 Dec 2026, Schools 31 Dec 2026)',
    '2026-12-11T00:00:00Z'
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
    (v_scheme_id, 'social_category', 'Target Community Category', 'in', 'OBC,EBC,DNT', 'Must belong to notified OBC, EBC, or De-notified/Nomadic/Semi-Nomadic Tribe (DNT) category.', true, 1),
    (v_scheme_id, 'education_level', 'Post-Matric Course Enrollment', 'in', 'class_11_12,iti,polytechnic,diploma,ug,pg,phd', 'Must be enrolled as a regular full-time student in recognized post-matriculation courses.', true, 2),
    (v_scheme_id, 'annual_family_income_inr', 'Parental / Guardian Income', 'lte', '250000', 'Combined annual family income must not exceed Rs. 2,50,000.', true, 3);

  DELETE FROM public.required_documents WHERE scheme_id = v_scheme_id;
  INSERT INTO public.required_documents (scheme_id, document_name, document_code, issuing_authority, notes, is_mandatory, sort_order) VALUES
    (v_scheme_id, 'OBC / EBC / DNT Community Certificate', 'CASTE_CERT', 'Tahsildar / Designated Revenue Officer', 'Notified category certificate.', true, 1),
    (v_scheme_id, 'Original Income & State/UT Domicile Certificate', 'INCOME_DOMICILE', 'Revenue Authority (>= Tahsildar)', 'Annual parental income <= Rs. 2,50,000.', true, 2),
    (v_scheme_id, 'Academic Marksheets & Institution Fee Receipt / Admission Letter', 'MARKS_FEE', 'Board & Institution', 'Verifies full-time regular enrollment.', true, 3),
    (v_scheme_id, 'Aadhaar Card, Passport Photo & Bank Passbook', 'AADHAAR_BANK', 'UIDAI / Bank', 'Aadhaar-linked bank account for DBT.', true, 4);

END $$;
