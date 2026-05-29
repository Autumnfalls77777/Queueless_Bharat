export function slugify(value = '') {
  return value
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function officeSlug(office) {
  if (!office) return '';
  return slugify(office.name || office.id || 'office');
}

export function officePath(office) {
  const slug = officeSlug(office);
  return `/office/${slug || office?.id}`;
}

export function matchesOfficeRouteParam(office, param) {
  if (!office || !param) return false;
  return String(office.id) === String(param) || officeSlug(office) === String(param);
}
