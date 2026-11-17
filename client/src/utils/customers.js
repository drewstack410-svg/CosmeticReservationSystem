import { formatUserName } from '../api/users';

export const CUSTOMER_SORT_OPTIONS = [
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'name_desc', label: 'Name (Z–A)' },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
];

export const CUSTOMER_ADDRESS_FILTERS = [
  { value: '', label: 'All addresses' },
  { value: 'with', label: 'With address' },
  { value: 'without', label: 'No address' },
];

export function getCustomerTimestamp(value) {
  if (!value) return 0;
  if (typeof value === 'string' || typeof value === 'number') {
    return new Date(value).getTime() || 0;
  }
  if (typeof value?.toDate === 'function') {
    return value.toDate().getTime();
  }
  if (value?._seconds != null) {
    return value._seconds * 1000;
  }
  return new Date(value).getTime() || 0;
}

export function customerMatchesSearch(user, query) {
  const name = formatUserName(user).toLowerCase();
  const email = (user.email || '').toLowerCase();
  if (name.includes(query) || email.includes(query)) return true;

  const addresses = Array.isArray(user.addresses) ? user.addresses : [];
  return addresses.some((address) => {
    const phone = (address.phone || '').toLowerCase();
    const contact = (address.contactFullName || '').toLowerCase();
    const location = [
      address.streetName,
      address.building,
      address.houseNo,
      address.formattedAddress,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return phone.includes(query) || contact.includes(query) || location.includes(query);
  });
}

export function filterAndSortCustomers(users, { searchQuery, genderFilter, addressFilter, sortBy }) {
  const query = searchQuery.trim().toLowerCase();

  let list = users.filter((user) => {
    if (genderFilter && (user.gender || '') !== genderFilter) {
      return false;
    }

    const addressCount = Array.isArray(user.addresses) ? user.addresses.length : 0;
    if (addressFilter === 'with' && addressCount === 0) return false;
    if (addressFilter === 'without' && addressCount > 0) return false;

    if (!query) return true;
    return customerMatchesSearch(user, query);
  });

  list = [...list].sort((a, b) => {
    if (sortBy === 'name_desc') {
      return formatUserName(b).localeCompare(formatUserName(a));
    }
    if (sortBy === 'newest') {
      return getCustomerTimestamp(b.createdAt) - getCustomerTimestamp(a.createdAt);
    }
    if (sortBy === 'oldest') {
      return getCustomerTimestamp(a.createdAt) - getCustomerTimestamp(b.createdAt);
    }
    return formatUserName(a).localeCompare(formatUserName(b));
  });

  return list;
}
