import { useEffect, useMemo, useState } from 'react';

import { fetchPublicSettings } from '../api/settings';

import { useCompany } from '../contexts/CompanyProvider';

import {

  formatLegalUpdatedDate,

  getLegalDefaultsFactory,

  getStoredLegalSections,

  normalizeLegalContent,

  resolveLegalDocumentSections,

} from '../theme/legalContent';



export function useLegalDocument(kind) {

  const { company } = useCompany();

  const [sections, setSections] = useState([]);

  const [lastUpdated, setLastUpdated] = useState(null);

  const [loading, setLoading] = useState(true);



  const defaultsFactory = useMemo(

    () => getLegalDefaultsFactory(kind),

    [kind],

  );



  useEffect(() => {

    let active = true;



    const load = async () => {

      setLoading(true);



      try {

        const data = await fetchPublicSettings();

        if (!active) return;



        const legal = normalizeLegalContent(data?.legalContent);

        const storedSections = getStoredLegalSections(legal, kind);



        setSections(resolveLegalDocumentSections(storedSections, defaultsFactory, company));

        setLastUpdated(formatLegalUpdatedDate(legal.updatedAt));

      } catch {

        if (active) {

          setSections(resolveLegalDocumentSections([], defaultsFactory, company));

          setLastUpdated(null);

        }

      } finally {

        if (active) {

          setLoading(false);

        }

      }

    };



    load();



    return () => {

      active = false;

    };

  }, [company, defaultsFactory, kind]);



  return { sections, lastUpdated, loading };

}

