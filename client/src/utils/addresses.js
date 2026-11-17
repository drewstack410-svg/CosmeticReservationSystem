export function createAddressId() {
  return `addr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function emptyAddress(overrides = {}) {
  return {
    id: createAddressId(),
    contactFullName: '',
    phone: '',
    streetName: '',
    building: '',
    houseNo: '',
    latitude: null,
    longitude: null,
    formattedAddress: '',
    isDefault: false,
    ...overrides,
  };
}

/** @param {object} address */
export function formatAddressSummary(address) {
  if (!address) return '';

  const contact = address.contactFullName?.trim();
  const phone = address.phone?.trim();
  const streetParts = [
    address.streetName,
    address.building,
    address.houseNo,
  ].filter(Boolean).map((part) => String(part).trim()).filter(Boolean);

  if (streetParts.length || contact || phone) {
    const location = streetParts.join(', ');
    return [contact, phone, location].filter(Boolean).join(' · ');
  }

  // Legacy address shape fallback
  const legacyParts = [
    address.line1,
    address.line2,
    [address.city, address.state].filter(Boolean).join(', '),
    address.postalCode,
    address.country,
  ].filter(Boolean);
  return legacyParts.join(' · ');
}

export function normalizeAddressesForSave(addresses) {
  if (!Array.isArray(addresses)) return [];

  return addresses.map((address) => ({
    id: String(address.id || createAddressId()),
    contactFullName: String(address.contactFullName || '').trim(),
    phone: String(address.phone || '').trim(),
    streetName: String(address.streetName || address.line1 || '').trim(),
    building: String(address.building || '').trim(),
    houseNo: String(address.houseNo || '').trim(),
    latitude: address.latitude != null ? Number(address.latitude) : null,
    longitude: address.longitude != null ? Number(address.longitude) : null,
    formattedAddress: String(address.formattedAddress || '').trim(),
    isDefault: Boolean(address.isDefault),
  }));
}

export function ensureSingleDefault(addresses) {
  if (!addresses.length) return addresses;
  if (addresses.length === 1) {
    return [{ ...addresses[0], isDefault: true }];
  }
  const defaultCount = addresses.filter((item) => item.isDefault).length;
  if (defaultCount === 1) return addresses;
  return addresses.map((item, index) => ({
    ...item,
    isDefault: index === 0,
  }));
}

/**
 * Prefer structured `addresses[]`; fall back to legacy `address` / `phoneNumber`.
 * @param {object} customer
 * @returns {object[]}
 */
export function resolveCustomerAddresses(customer) {
  const list = Array.isArray(customer?.addresses) ? customer.addresses.filter(Boolean) : [];
  if (list.length > 0) return list;

  const legacyAddress = String(customer?.address || '').trim();
  const legacyPhone = String(customer?.phoneNumber || customer?.phone || '').trim();
  if (!legacyAddress && !legacyPhone) return [];

  return [{
    id: 'legacy',
    contactFullName: formatUserNameFromCustomer(customer) || 'Address',
    phone: legacyPhone,
    streetName: legacyAddress,
    building: '',
    houseNo: '',
    formattedAddress: legacyAddress,
    isDefault: true,
  }];
}

function formatUserNameFromCustomer(customer) {
  const parts = [customer?.firstName, customer?.middleName, customer?.lastName]
    .map((part) => String(part || '').trim())
    .filter(Boolean);
  if (parts.length) return parts.join(' ');
  return String(customer?.displayName || customer?.name || '').trim();
}

export function formatAddressLocation(address) {
  if (!address) return '';
  const parts = [address.streetName, address.building, address.houseNo]
    .filter(Boolean)
    .map((part) => String(part).trim())
    .filter(Boolean);
  if (parts.length) return parts.join(', ');
  return address.line1 || address.formattedAddress || '';
}

export function isAddressComplete(address) {
  if (!address) return false;
  return Boolean(
    address.contactFullName?.trim()
    && address.phone?.trim()
    && address.streetName?.trim(),
  );
}
