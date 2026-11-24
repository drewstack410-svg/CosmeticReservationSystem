import LegalDocumentPage from '../components/layouts/LegalDocumentPage';
import { useLegalDocument } from '../hooks/useLegalDocument';

function CookiePolicy() {
  const { sections, lastUpdated, loading } = useLegalDocument('cookiePolicy');

  return (
    <LegalDocumentPage
      title="Cookie Policy"
      lastUpdated={lastUpdated}
      sections={sections}
      loading={loading}
    />
  );
}

export default CookiePolicy;
