# JANASATHI AI — Phase 5 Official Source-Verification Manifest

- **Audit Date:** 2026-12-16
- **Baseline:** 9 verified schemes (`004_phase3_scheme_fields_and_seed.sql`, audited `2026-12-11`)
- **Expanded Registry Count:** **25 verified schemes** (9 baseline re-verified + 16 newly verified via `007_phase5_verified_scholarship_expansion.sql`)
- **Excluded / Withheld Schemes (No Artificial Padding):**
  - *Ministry of Minority Affairs Central Pre-Matric, Post-Matric & Merit-cum-Means (MoMA):* Intentionally **excluded** because Ministry / parliamentary clarifications confirmed central implementation has not been approved beyond the 2021–22 cycle and remains inactive for fresh NSP submissions.
  - *AP Yuva Nestham:* Intentionally **excluded** (historical scheme inactive in AP; distinct from other states' similarly named programs).

---

## Verified Portal Authorities Referenced
1. **National Scholarship Portal (NSP):** `https://scholarships.gov.in/` (MeitY / GoI)
2. **myScheme Portal:** `https://www.myscheme.gov.in/` (MeitY / GoI)
3. **Jnanabhumi (Government of Andhra Pradesh):** `https://jnanabhumi.ap.gov.in/` (AP Social Welfare Dept)
4. **AP GSWS Beneficiary Management:** `https://bm-sgsw.ap.gov.in/BM/` (AP School Education & Sachivalayam)
5. **AICTE Schemes & PG Portal:** `https://www.aicte-india.org/` / `https://pgscholarship.aicte.gov.in/`
6. **DST INSPIRE Portal:** `https://online-inspire.gov.in/`
7. **DEPwD (Disability Scholarships & UDID):** `https://depwd.gov.in/`
8. **UGC & FRG Portal:** `https://www.ugc.gov.in/` / `https://frg.ugc.ac.in/`
9. **Ministry of Tribal Affairs Fellowship Portal:** `https://fellowship.tribal.gov.in/`

---

## Complete Verified Scheme Inventory (25 Schemes)

### Baseline Audited Records Re-Verified (`2026-12-16`)

| # | Slug | Official Scheme | Level / Region | Status as of `2026-12-16` | Verified Key Criteria & Caveats | Official URL |
|---|---|---|---|---|---|---|
| 1 | `ap-post-matric-rtf` | AP Post-Matric Scholarship — RTF | State (Andhra Pradesh) | Unconfirmed (Check Jnanabhumi) | Income <= Rs. 2,50,000; Convener Quota; >=75% attendance; AP asset/employee/taxpayer caps | `https://jnanabhumi.ap.gov.in/` |
| 2 | `ap-post-matric-mtf` | AP Post-Matric Scholarship — MTF | State (Andhra Pradesh) | Unconfirmed (Check Jnanabhumi) | Rs. 10k (ITI) / 15k (Poly) / 20k (Degree+); <= Rs. 2,50,000; AP asset caps | `https://jnanabhumi.ap.gov.in/` |
| 3 | `ap-ntr-vidyonnathi` | NTR Vidyonnathi Scheme (AP) | State (Andhra Pradesh) | Unconfirmed (Check Jnanabhumi) | Ages 21–32/35/37/42 (category-aware); Grad/Final UG; <= Rs. 6,00,000; first-time coaching | `https://jnanabhumi.ap.gov.in/` |
| 4 | `central-pm-usp-csss` | PM-USP Central Sector Scheme (CSSS) | Central (All India) | **Open** (`2026-12-31`) | Distinct Fresh (>=80th Class 12 percentile, 1st-yr regular UG) vs Renewal (>=50% marks, >=75% attendance); <= Rs. 4,50,000 | `https://www.myscheme.gov.in/schemes/pm-usp-csss` |
| 5 | `central-aicte-pragati` | AICTE Pragati Scholarship for Girl Students | Central (All India) | **Open** (`2026-12-31`) | Girls only (max 2/family); Tech Degree/Dip 1st-yr or Lateral Entry; <= Rs. 8,00,000; AICTE institute; Rs. 50,000/yr | `https://www.myscheme.gov.in/schemes/pssfgs-td` |
| 6 | `central-aicte-saksham` | AICTE Saksham Scholarship (Specially Abled) | Central (All India) | **Open** (`2026-12-31`) | Disability >=40%; Tech Degree/Dip 1st-yr or Lateral; <= Rs. 8,00,000; Rs. 50,000/yr | `https://scholarships.gov.in/public/schemeGuidelines/AICTE/AICTE_2012_G.pdf` |
| 7 | `central-nmms-scholarship` | National Means-cum-Merit Scholarship (NMMS) | Central (All India) | **Open** (`2026-12-31`) | Class IX entry / X–XII renewal in Govt/Local/Aided schools; <= Rs. 3,50,000; >=55% Class VII (50% SC/ST); Rs. 12,000/yr | `https://www.education.gov.in/en/national-means-cum-merit-scholarship-scheme-nmmss` |
| 8 | `central-pms-sc` | Post-Matric Scholarship for SC Students | Central (All India) | Unconfirmed (State-routed) | SC category; Post-Matric XI–Ph.D.; <= Rs. 2,50,000; non-full-time-employed | `https://www.myscheme.gov.in/schemes/pmsssc` |
| 9 | `central-pm-yasasvi-pms` | PM-YASASVI Post-Matric (OBC, EBC, DNT) | Central (All India) | Unconfirmed (State-routed; corrected Dec 11 note) | OBC/EBC/DNT; Post-Matric XI–Ph.D.; <= Rs. 2,50,000; state-routed | `https://www.myscheme.gov.in/schemes/pm-yasasvi-pms-obc-ebc-dnt` |

### Newly Verified Expansion Schemes Added in Phase 5 (`2026-12-16`)

| # | Slug | Official Scheme | Department | Region | Deadline / Status | Verified Benefits & Eligibility Highlights | Official URL |
|---|---|---|---|---|---|---|---|
| 10 | `central-aicte-swanath` | AICTE Swanath Scholarship (Degree / Diploma) | AICTE, MoE | Central | **Open** (`2026-12-31`) | Rs. 50,000/yr (up to 4 yrs Degree / 3 yrs Dip); Orphans/COVID orphans/Martyr wards/critically ill parents; <= Rs. 8,00,000; AICTE institute | `https://www.myscheme.gov.in/schemes/aicte-ssss` |
| 11 | `central-aicte-pg-scholarship` | AICTE Post Graduate Scholarship (GATE/CEED/GPAT) | AICTE, MoE | Central | **Open** (`2027-03-15`) | Rs. 12,400/month up to 24 months; valid GATE/CEED/GPAT at admission; full-time M.E./M.Tech/M.Arch/M.Des/M.Pharm; no income cap | `https://www.aicte-india.org/schemes/students-development-schemes/pg-scholarship` |
| 12 | `central-dst-inspire-she` | DST INSPIRE-SHE Scholarship | DST, Ministry of S&T | Central | Unconfirmed | Rs. 80,000/yr (Rs. 60k + Rs. 20k research); ages 17–22; Basic/Natural Sciences B.Sc./Int-M.Sc. (excludes B.Tech/MBBS); Top 1% 12th Board / Top 10k JEE-NEET | `https://www.myscheme.gov.in/schemes/inspire-she` |
| 13 | `central-pm-vidyalaxmi` | PM-Vidyalaxmi QHEI Loan & Interest Subvention | Higher Education, MoE | Central | Unconfirmed (Rolling portal) | Collateral-free QHEI loans; 75% credit guarantee <= Rs. 7.5L; 3% interest subvention <= Rs. 8L (<= Rs. 4.5L eligible for 100% CSIS); Top NIRF QHEI merit | `https://www.myscheme.gov.in/schemes/pm-vidyalaxmi` |
| 14 | `central-depwd-post-matric` | Post-Matric Scholarship for Students with Disabilities | DEPwD, MSJE | Central | **Open** (`2026-12-31`) | Fees <= Rs. 1.40–1.50L/yr + Rs. 1,200/650 mo maintenance + Rs. 1,500 books + disability allow.; >=40% PwD + UDID consent; <= Rs. 2,50,000 | `https://www.myscheme.gov.in/schemes/pmswd` |
| 15 | `central-depwd-top-class` | Top Class Education for Students with Disabilities | DEPwD, MSJE | Central | **Open** (`2026-12-31`) | Tuition <= Rs. 1.90–2.00L/yr + Rs. 3k/mo + Rs. 5k/yr books + Rs. 30k laptop/assistive + Rs. 2k/mo allowance; >=40% PwD + UDID; <= Rs. 8,00,000; Notified Institute | `https://www.myscheme.gov.in/schemes/tceswd` |
| 16 | `central-depwd-pre-matric` | Pre-Matric Scholarship for Students with Disabilities | DEPwD, MSJE | Central | Unconfirmed | Rs. 800/500 mo (12 mos) + Rs. 1k books + disability allow.; Classes IX–X in recognized Board/Govt schools; >=40% PwD + UDID; <= Rs. 2,00,000 | `https://www.myscheme.gov.in/schemes/pre-matric-disabilities` |
| 17 | `central-top-class-sc` | Top Class Education Scheme for SC Students | MSJE | Central | **Closed** (`2026-12-11`) | Full tuition + Rs. 86,000 Yr-1 / Rs. 41,000 subsequent academic allowance; SC; <= Rs. 8,00,000; Notified premier institute | `https://scholarships.gov.in/` |
| 18 | `central-pms-st` | Post-Matric Scholarship Scheme for ST Students | Ministry of Tribal Affairs | Central | Unconfirmed (State-routed) | Compulsory fees + Rs. 300–1,200/mo allowance by group; ST; Post-Matric XI–Ph.D.; <= Rs. 2,50,000 | `https://www.myscheme.gov.in/schemes/pmsst` |
| 19 | `central-nfst-st` | National Fellowship & Scholarship for ST (NFST) | Ministry of Tribal Affairs | Central | Unconfirmed | Fellowship Rs. 37k/42k mo + HRA (Ph.D.) OR Top Class tuition/living in notified institutes; ST category | `https://fellowship.tribal.gov.in/` |
| 20 | `central-pm-yasasvi-top-school` | PM-YASASVI Top Class Schools (OBC/EBC/DNT) | MSJE | Central | **Open** (`2026-12-31`) | Up to Rs. 75,000/yr (IX–X) and Rs. 1,25,000/yr (XI–XII); OBC/EBC/DNT; <= Rs. 2,50,000; Notified Top Class School | `https://www.myscheme.gov.in/schemes/pm-yasasvi-top-class-school` |
| 21 | `central-pm-yasasvi-top-college` | PM-YASASVI Top Class College (OBC/EBC/DNT) | MSJE | Central | **Closed** (`2026-12-11`) | Tuition <= Rs. 2.00L/yr private college (Rs. 3.72L/yr private CPL flight club) + living allowances; OBC/EBC/DNT; <= Rs. 2,50,000; Notified institute | `https://www.myscheme.gov.in/schemes/tce-obc` |
| 22 | `central-ugc-pg-single-girl` | UGC PG Indira Gandhi Single Girl Child | UGC, MoE | Central | Unconfirmed | Rs. 36,200/yr for 2 yrs; single girl child (no brothers; twin daughters eligible); 1st-yr regular non-professional PG; <=30 yrs; no income limit | `https://www.myscheme.gov.in/schemes/pgsgc` |
| 23 | `central-ugc-sjsgc-phd` | UGC Savitribai Jyotirao Phule Single Girl Child (SJSGC) | UGC, MoE | Central | Unconfirmed | Rs. 37,000/mo (JRF) -> Rs. 42,000/mo (SRF) + contingency; single girl child full-time Ph.D. on FRG portal | `https://frg.ugc.ac.in/` |
| 24 | `ap-thalliki-vandanam` | AP Thalliki Vandanam (School & Intermediate Aid) | School Ed / GSWS, Govt of AP | State (AP) | Unconfirmed | Rs. 15,000/yr (Rs. 13k DBT to mother + Rs. 2k school infra); Classes I–XII; >=75% attendance; AP Rice Card, rural/urban income, <300 units, AP asset/govt/tax rules | `https://bm-sgsw.ap.gov.in/BM/` |
| 25 | `ap-overseas-vidya-nidhi` | AP Overseas Education Aid (Ambedkar Overseas Vidya Nidhi / Videshi Vidya Deevena) | Welfare Depts, Govt of AP | State (AP) | Unconfirmed | Foreign tuition (generally Rs. 10–20L+ by rank/category) + one-way airfare + visa; AP domicile SC/ST/BC/EBC/Kapu/Minority; >=60% marks; <=35 yrs; <= Rs. 6–8L by GO | `https://jnanabhumi.ap.gov.in/` |

---

## Eligibility Rule Principles Applied
1. Complex non-numeric requirements (Top Class Notified Institutes, NIRF QHEI lists, Top 1% Board / Natural Sciences stream matching, QS/THE overseas university ranks, UDID Swavlamban consent, AP Rice Card & 300-unit household verification, and UGC non-professional PG track boundaries) use `rule_operator = 'text'` so the engine strictly returns **Additional Information Required** (`Verify manually against official guidance`) instead of fabricating numeric proxies.
2. **INSPIRE-SHE** explicitly rejects engineering/technical/diploma/school/Ph.D. stages (`ug_technical_year1`, `ug_technical_lateral`, `diploma_*`, `iti`, school, `phd`) so B.Tech applicants are never falsely marked eligible.
3. **PM-USP CSSS** preserves strict Class 12 Board stream percentile (`>=80`, Fresh) vs Renewal (`>=50%` marks, `>=75%` attendance).
4. **Closed windows (`central-top-class-sc` and `central-pm-yasasvi-top-college` closing `2026-12-11`)** are preserved honestly with explicit `Closed` indicators alongside Open (`2026-12-31`, `2027-03-15`) and Unconfirmed (`Unknown`) records.
