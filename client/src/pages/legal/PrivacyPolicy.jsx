import LegalDocumentPage from '../../components/legal/LegalDocumentPage';
import { useLegalDocument } from '../../hooks/useLegalDocument';

function PrivacyPolicy() {
  const { sections, lastUpdated, loading } = useLegalDocument('privacyPolicy');

  return (
    <LegalDocumentPage
      title="Privacy Policy"
      lastUpdated={lastUpdated}
      sections={sections}
      loading={loading}
    />
  );
}

export default PrivacyPolicy;
