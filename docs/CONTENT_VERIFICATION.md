# Research and content verification — Dr. Sona Bhatia
Checked: **30 December 2026**. Nothing here has been confirmed by Dr. Bhatia herself.

## Sources
| # | Source | Type |
|---|--------|------|
| 1 | https://khar.hindujahospital.com/assets/pdf/consultant-schedule-new-open-artwork.pdf | First party (hospital schedule, PDF dated 2021–2024) |
| 2 | https://khar.hindujahospital.com/contact-us-helpline/ | First party (hospital contacts) |
| 3 | https://www.logintohealth.com/dentist/sona-bhatia | Third-party directory |
| 4 | https://www.practo.com/mumbai/doctor/dr-sona-bhatia-dentist-2 | Third-party directory (read via search excerpt; direct fetch failed) |
| 5 | https://www.lybrate.com/mumbai/doctor/dr-sona-bhatia-dentist | Third-party directory |
| 6 | https://www.justdial.com/Mumbai/Dr-Sona-Bhatia-P-D-Hinduja-Hospital-Near-Khar-Telephone-Exchange-Khar-West/022PXX22-XX22-191203234141-B9Q4_BZDET | Third-party listing |

## Published on the site
| Item | Basis |
|------|-------|
| Name, "Dental Surgeon", Mumbai | 1, 3–6 |
| BDS (Mumbai) | 3–6 |
| Listed at P. D. Hinduja Hospital, Khar | 1 (and 4–6). The PDF may be out of date. |
| Hospital address, 022-45108989 / 022-61548989, info.khar@hindujahospital.com | 2. These are hospital contacts, not the doctor's own. |
| Languages: English, Hindi | 3, 5 |
| Areas: general, cosmetic, smile design, whitening, implants, prosthetics, rotary endodontics, paediatric, dental surgery | 3, 4 |

## Held back until confirmed (`confirmed: false` in `src/content/doctor.ts`)
- Nair Hospital Dental College, 1998 (4, 5, 6)
- Maharashtra State Dental Council registration A-7017 (4, 6). Verify with the Council; the ethics code expects it on a profile page.
- Indian Dental Association membership (3)
- Fortis Hospital, Mulund association (3; historical)

## Deliberately not published
Years of experience (sources disagree: 14 vs 28), "best"/"Maxillo-Facial Surgeon" wording (3; BDS alone does not support a specialist title), consultation fee, consulting hours (sources disagree), ratings, reviews, testimonials, before/after images, emergency availability, branded systems.

## Treatments
All ten pages are published because each maps to an area listed in source 3 or 4 (crowns/bridges and restorative dentistry are inferred from "prosthodontics / high-end prosthetic work" and general care). `verification: 'directory'` marks them. To withdraw one, set `published: false` in `src/content/treatments.ts`; it disappears from navigation, routes and the sitemap.

## Regulatory points needing professional review (not a compliance claim)
- Secondary sources report that the Dental Council of India was replaced by the National Dental Commission in March 2026 and that the Revised Dentists (Code of Ethics) Regulations, 2014 continue to apply: factual websites are permitted; superiority claims are not. An October 2026 advisory on testimonials and before/after images was also reported. **Verify against the Gazette.**
- DPDP Act 2023 / DPDP Rules 2025 (notified 13 November 2025), with core notice and consent duties reported to apply from May 2027.
- All medical copy and every 3D model needs clinical review. None has had it.

## Needed from Dr. Bhatia before launch
1. Authorised portrait and practice photographs (set `doctor.portrait`).
2. Confirmation of current practice location(s), days, hours and preferred phone/WhatsApp.
3. Registration number, degree details, further training certificates, memberships.
4. Confirmed list of treatments offered and ages seen.
5. Her own words for the biography and approach to care.
6. Clinical review of treatment pages, articles, FAQs and 3D illustrations.
7. Appointment destination (email/CRM webhook), retention period and grievance contact.
8. Domain name; legal review of privacy, terms and disclaimer.

## Missing references
The mockups, the ENT reference website (no URL given) and any photographs were not attached to the brief. The design follows the written direction only; the site structure was built from the brief's own page list.
