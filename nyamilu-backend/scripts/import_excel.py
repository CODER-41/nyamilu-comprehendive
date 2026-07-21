"""
One-time (and on-demand) Excel import for existing student/class/fee records.
See design.md section 5, rules.md R-31 (all-or-nothing batch validation).

Usage (inside the api container):
    docker compose exec api python scripts/import_excel.py path/to/students.xlsx
"""
import sys

import pandas as pd


def validate_rows(df: pd.DataFrame) -> list[str]:
    """Return a list of human-readable errors; empty list means the batch is clean."""
    errors = []
    if df["admission_number"].duplicated().any():
        dupes = df[df["admission_number"].duplicated()]["admission_number"].tolist()
        errors.append(f"Duplicate admission numbers: {dupes}")
    # TODO: add further validation (required fields, parseable dates, valid class refs)
    return errors


def main(path: str):
    df = pd.read_excel(path)
    errors = validate_rows(df)
    if errors:
        print("Import rejected — fix these rows and re-run:")
        for e in errors:
            print(f"  - {e}")
        sys.exit(1)

    # TODO: wrap the actual insert in a single DB transaction (rules.md R-31)
    print(f"Validated {len(df)} rows. TODO: implement transactional import.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python scripts/import_excel.py <path_to_excel_file>")
        sys.exit(1)
    main(sys.argv[1])
