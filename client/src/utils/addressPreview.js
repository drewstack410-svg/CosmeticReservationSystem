import { formatAddressLocation } from './addresses';

export function buildAddressPreviewLabel(address) {
  if (!address) return '';
  if (address.formattedAddress?.trim()) {
    return address.formattedAddress.trim();
  }
  return formatAddressLocation(address);
}
