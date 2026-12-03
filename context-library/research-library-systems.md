# How real library systems store and protect data — and what libra25 adopts

Research date: 2026-12-03. Sources are listed at the end. Vendor pages (Follett, ByWater) describe their own products; treat feature claims as claims.

## 1. The data model every integrated library system (ILS) shares

Open-source Koha (≈270 tables) and commercial school systems such as Follett Destiny use the same core split. The names differ; the layers do not.

| Layer | Koha table(s) | What it holds | libra25 today |
|---|---|---|---|
| **Title / bibliographic record** | `biblio`, `biblioitems` (selected MARC fields), `biblio_metadata` (full MARC) | One row per work/edition: title, author, ISBN, subjects, call number | `books` (title, author, ISBN, category, description, cover, year) |
| **Item / copy** | `items` (`itemnumber`, barcode, status, location, `issues` counter) | One row per physical copy on a shelf | `book_copies` (barcode, condition, status, holder, version) |
| **Patron** | `borrowers` + `categories` (patron types) | People who borrow, grouped into categories with their own rules | `users` with a fixed `role` |
| **Current loans** | `issues` | Loans that are still out | `loans` where `status = ACTIVE/OVERDUE` |
| **Loan history** | `old_issues`, `statistics` | Closed loans and an anonymisable statistics stream | `loans` where `returnedAt` is set, plus `book_history` |
| **Holds** | `reserves` → `old_reserves` | Queue per title, resolved holds archived | `reservations` (PENDING, WAITING, FULFILLED…) |
| **Rules** | `circulation_rules` (patron category × item type × branch) | Loan length, max items, renewals, fines | Constants in code (14 days, 2 renewals) |
| **Audit** | `action_logs` | Who changed what, when | `book_history`, `domain_audits` |

Key lessons:

1. **Title and copy are separate.** Search and reviews hang off the title; circulation hangs off the copy and its barcode. libra25 already does this correctly.
2. **Current and historical circulation are separated** (`issues` vs `old_issues`). Keeps the hot table small and makes privacy rules (below) easy to apply to history only. libra25 keeps both in `loans`; indexes on `status` and `returnedAt` cover it at school scale. Revisit at ~1M loans.
3. **Rules are data, not code.** Koha resolves loan length, item limits and renewals from a matrix of *patron category × item type*. Destiny exposes "patron types" (student, teacher, staff) the same way. This is what lets a teacher borrow 10 books for 28 days while a student borrows 3 for 14.
4. **Statistics are a separate append-only stream** so reports never depend on live rows that may be deleted or anonymised.

## 2. Privacy and security practices

- **Anonymised reading history.** Koha's nightly `batch_anonymise` job strips the borrower from old loans after a retention period while keeping the statistics; categories choose *Never / Default / Forever* and patrons may override (`OPACPrivacy`). GDPR support adds lock → anonymise → delete tiers, and since 20.11 a *pseudonymised* statistics table keeps rich data that cannot be linked back to a person.
- **Least privilege.** Destiny gates each report behind a permission (for example "Generate patron reports"). Staff see what their job needs.
- **Every state change is attributed.** Action logs record the actor. libra25's `book_history` + `domain_audits` already enforce this with server-verified actors.

## 3. What school librarians actually run every day (Destiny, Koha)

- **Current Checkouts / Overdues** report — who has what, what is late.
- **Patron statistics — summary** for *today, this month, this year* and **historical** by patron type, to measure reading programmes.
- **Report builder / exports** — pick columns and a format, hand it to the principal or a grant.
- **Holds to pull** list, **checkout/check-in** by barcode, **bulk catalogue import** (MARC or spreadsheet), **inventory**.

## 4. What libra25 adopts (this branch and next)

| Adopted now (branch `feature/staff-workspace-reports-ux`) | Planned next |
|---|---|
| Staff workspace separate from the student OPAC, permission-gated (ASSISTANT, ADMIN) | Patron categories table (STUDENT, TEACHER, STAFF) + `circulation_rules` matrix replacing code constants |
| Reports for day / week / month / year: loans issued, returned, overdue, active readers, most-borrowed titles, per-reader table | Nightly anonymisation of loans older than the retention period (keep counts, drop `studentId`), with a pseudonymised `circulation_statistics` table |
| Exports to CSV, Excel (.xlsx) and Word (.docx) | MARC21 / ISBN-lookup import alongside spreadsheet import |
| Bulk import by pasting spreadsheet rows (title, author, ISBN, category, year, copies) with validation preview, idempotent by ISBN | `old_loans` split when history passes ~1M rows |
| Audit for every import and export (who, when, how many rows) | Inventory (shelf-reading) mode with a phone camera barcode scanner |

## 5. Teachers

Teachers are borrowers with different rules (longer loans, more items, class sets) and readers' advisors (reading lists for a class). Doing this properly needs the patron-category model above, which is a database migration on the shared database — so it is planned, not applied, on this branch. The UI treats a teacher as a reader until then.

## Sources

- Koha schema (SchemaSpy): https://schema.koha-community.org/main/
- Koha main tables memory aid (Urungi manual): https://wiki.ilsas.uniwa.gr/en/Urungi/Urungi-Manual/Annexes
- Follett Destiny — Current Checkouts/Fines report: https://destinyhelp200en.follettsoftware.com/content/t_check_out_report.htm
- Follett Destiny — Patron Statistics Summary: https://destinyhelp235en.follettsoftware.com/content/t_generate_patron_stats_summary_rprt.htm
- Follett Destiny — Patron Statistics Historical: https://destinyhelp240en.follettsoftware.com/content/t_generate_patron_stats_historical_rprt.htm
- Follett Destiny — Report Builder 2.0: https://destinyhelp240en.follettsoftware.com/content/Report-Builder-2.htm
- ByWater — Patron privacy and circulation history in Koha: https://bywatersolutions.com/news/patron-privacy-circulation-history-koha
- Koha community — GDPR: https://wiki.koha-community.org/wiki/Gdpr
- ByWater — Pseudonymization in 21.05: https://aspen.bywatersolutions.com/education/pseudonymization-in-21-05-the-new-feature-youll-want-to-learn-to-spell-and-pronounce
