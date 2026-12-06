# Security Specification (`security_spec.md`)

## 1. Data Invariants
1. Only the fixed document `/reports/latest` is readable (`get`) and writable (`create`, `update`) by users without login as requested, while `list` and `delete` remain disabled.
2. Strict schema validation enforces exact allowed keys, valid numeric/string types, string length caps (`date <= 40`, `fileName <= 160`, `ten <= 120`), and bounded `rows` array (`1..21`).
3. `createdAt` and `updatedAt` are strictly validated against `request.time`, and `createdAt` is immutable on update.
4. No PII is stored anywhere in `/reports/latest`.
