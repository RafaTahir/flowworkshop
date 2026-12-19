"""Rebuild the small, offline city reach snapshot. See docs/customer-reach.md."""
import argparse
import csv
import hashlib
import json
from pathlib import Path

# Flow ID, JRC urban centre ID (not the UN city ID), World Bank economy.
CITIES = {
    'new-york': (8099, 'USA'), 'san-francisco': (1461, 'USA'),
    'toronto': (2869, 'CAN'), 'mexico-city': (5402, 'MEX'),
    'sao-paulo': (7277, 'BRA'), 'london': (5816, 'GBR'),
    'paris': (2878, 'FRA'), 'berlin': (5483, 'DEU'),
    'lagos': (1289, 'NGA'), 'nairobi': (1717, 'KEN'),
    'cape-town': (431, 'ZAF'), 'dubai': (1007, 'ARE'),
    'mumbai': (7599, 'IND'), 'bangkok': (2315, 'THA'),
    'kuala-lumpur': (1648, 'MYS'), 'singapore': (178, 'SGP'),
    'jakarta': (5472, 'IDN'), 'ho-chi-minh-city': (5239, 'VNM'),
    'manila': (2323, 'PHL'), 'shanghai': (11345, 'CHN'),
    'seoul': (348, 'KOR'), 'tokyo': (5929, 'JPN'),
    'sydney': (2324, 'AUS'), 'auckland': (1147, 'NZL'),
}
YEARS = [2000, 2010, 2015, 2020, 2025]
INDICATORS = ['internet', 'con9a', 'account_t_d', 'fin26b', 'merchant_pay']
FILES = {
    'GHS_UCDB_THEME_GHSL_GLOBE_R2024A.csv':
        '2089230de9e6b11fc296b78cf27247df606a40608fbab3ae0e733c98c6ddf4f0',
    'GHS_UCDB_THEME_GENERAL_CHARACTERISTICS_GLOBE_R2024A.csv':
        '14ed8d3e74e568983f1d137a9c106755fde8ae96422e1deba2ee80760a5b76cb',
    'GlobalFindexDatabase2025.csv':
        'dce89f60a9aceaf60a7be62b56b6a52e4d47405ee48fe2e2227da60f2a9d51cd',
}
OUTPUT = Path(__file__).resolve().parents[1] / 'src/features/cities/marketSignals/reachSnapshot.json'


def records(directory, filename, encoding='utf-8-sig'):
    file = directory / filename
    with file.open('rb') as raw:
        if hashlib.file_digest(raw, 'sha256').hexdigest() != FILES[filename]:
            raise ValueError(f'{filename} changed. Check the release, schema and values before updating the pin.')
    with file.open(encoding=encoding, newline='') as stream:
        yield from csv.DictReader(stream)


def urban_centres(rows):
    wanted = {key for key, _ in CITIES.values()}
    found = {}
    for row in rows:
        key = int(row['ID_UC_G0'])
        if key in wanted:
            if key in found:
                raise ValueError(f'Duplicate JRC ID {key}')
            found[key] = row
    return found


def survey(directory):
    countries = {code for _, code in CITIES.values()}
    result = {code: {} for code in sorted(countries)}
    for row in records(directory, 'GlobalFindexDatabase2025.csv'):
        code = row['codewb']
        if row['year'] != '2024' or code not in countries:
            continue
        group = {('all', 'all'): 'national', ('urbanicity', 'urban'): 'urban'}.get((row['group'], row['group2']))
        if not group:
            continue
        if group in result[code]:
            raise ValueError(f'Duplicate Findex group {code} {group}')
        values = [None if row[f] == 'NA' else float(row[f]) for f in INDICATORS]
        if None in values[:3] or any(v is not None and not 0 <= v <= 1 for v in values):
            raise ValueError(f'Check Findex rates {code} {group}')
        result[code][group] = values
    for code, groups in result.items():
        if set(groups) != {'urban', 'national'}:
            raise ValueError(f'Incomplete survey for {code}')
        if any(n is None and u is not None for n, u in zip(groups['national'], groups['urban'])):
            raise ValueError(f'Urban indicator without a national comparator in {code}')
    return result


def snapshot(jrc, findex):
    ghsl = urban_centres(records(jrc, 'GHS_UCDB_THEME_GHSL_GLOBE_R2024A.csv', 'latin-1'))
    general = urban_centres(records(jrc, 'GHS_UCDB_THEME_GENERAL_CHARACTERISTICS_GLOBE_R2024A.csv'))
    cities = {}
    for city, (key, code) in CITIES.items():
        row, names = ghsl[key], general[key]
        centre = names['GC_UCN_MAI_2025']
        if centre != row['GC_UCN_MAI_2025']:
            raise ValueError(f'Boundary mismatch for {city}')
        aliases = [s.strip() for s in names['GC_UCN_LIS_2025'].split(';')]
        nearby = [s for s in aliases if s and s not in (centre, 'New York')][:2]
        history = []
        for year in YEARS:
            total, other, residential = (int(float(row[f'GH_BUS_{use}_{year}'])) for use in ('TOT', 'NRE', 'RES'))
            if total <= 0 or other + residential != total:
                raise ValueError(f'Footprints do not reconcile for {city} in {year}')
            history.append([total, other])
        cities[city] = dict(centre=centre, centreId=key, economy=code, nearby=nearby,
                            areaKm2=int(float(row['GC_UCA_KM2_2025'])), footprintM2=history)
    return dict(years=YEARS, indicators=INDICATORS, cities=cities, economies=survey(findex))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('jrc', type=Path, help='Folder with both extracted JRC CSVs')
    parser.add_argument('findex', type=Path, help='Folder with the Global Findex CSV')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = snapshot(args.jrc, args.findex)
    lines = ['{', '  "years": ' + json.dumps(YEARS) + ',', '  "indicators": ' + json.dumps(INDICATORS) + ',']
    for name in ('cities', 'economies'):
        lines.append(f'  "{name}": {{')
        lines.append(',\n'.join(f'    "{key}": ' + json.dumps(row, ensure_ascii=False) for key, row in data[name].items()))
        lines.append('  },' if name == 'cities' else '  }')
    content = '\n'.join(lines + ['}', ''])
    if args.check:
        if OUTPUT.read_text(encoding='utf-8') != content:
            raise SystemExit('Reach snapshot differs from the original CSVs.')
    else:
        OUTPUT.write_text(content, encoding='utf-8', newline='\n')
    print(f"Verified {len(data['cities'])} urban centres and {len(data['economies'])} economies.")
