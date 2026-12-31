/** Returns the lowercase name with its likely singular and plural forms, because iNaturalist names groups in plural ("Bats"). */
export function nameVariants(name: string): string[] {
  const base = name.trim().toLowerCase().replace(/\s+/g, ' ');
  const variants = [base, `${base}s`, `${base}es`];
  if (base.endsWith('y')) variants.push(`${base.slice(0, -1)}ies`);
  if (base.endsWith('ies')) variants.push(`${base.slice(0, -3)}y`);
  if (base.endsWith('es')) variants.push(base.slice(0, -2));
  if (base.endsWith('s')) variants.push(base.slice(0, -1));
  return [...new Set(variants)].filter((variant) => variant.length > 1);
}
