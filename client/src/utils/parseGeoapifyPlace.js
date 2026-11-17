/**
 * Map a Geoapify place feature to address fields.
 */
export function parseGeoapifyPlace(feature) {
  if (!feature?.properties) return null;

  const props = feature.properties;
  const streetName = props.street || props.road || props.address_line1?.split(',')[0]?.trim() || '';
  const houseNo = props.housenumber || '';
  const building = props.building || props.name || '';

  const lat = props.lat ?? feature.geometry?.coordinates?.[1] ?? null;
  const lon = props.lon ?? feature.geometry?.coordinates?.[0] ?? null;

  return {
    streetName: streetName || props.formatted?.split(',')[0]?.trim() || '',
    building,
    houseNo,
    latitude: lat != null ? Number(lat) : null,
    longitude: lon != null ? Number(lon) : null,
    formattedAddress: props.formatted || props.address_line1 || '',
  };
}
