import LegalDocumentPage from '../../components/legal/LegalDocumentPage';
import { useLegalDocument } from '../../hooks/useLegalDocument';

function TermsOfService() {
  const { sections, lastUpdated, loading } = useLegalDocument('termsOfService');

  return (
    <LegalDocumentPage
      title="Terms of Service"
      lastUpdated={lastUpdated}
      sections={sections}
      loading={loading}
    />
  );
}

export default TermsOfService;
