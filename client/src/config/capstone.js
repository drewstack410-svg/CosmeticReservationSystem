/**
 * Capstone demo mode helpers.
 * The live flag comes from the server (`IS_CAPSTONE`) via CapstoneProvider.
 */
export { useCapstone } from '../contexts/CapstoneProvider';

export function isCapstoneHiddenPath(pathname, isCapstone = false) {
  if (!isCapstone) return false;

  return (
    pathname.startsWith('/dashboard/theme')
    || pathname.startsWith('/dashboard/legality')
    || pathname === '/dashboard/access'
    || pathname.startsWith('/dashboard/licensing')
    || pathname === '/license'
    || pathname === '/license-expired'
    || pathname === '/signup'
  );
}
