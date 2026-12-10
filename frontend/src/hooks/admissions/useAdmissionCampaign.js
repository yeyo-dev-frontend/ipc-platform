import { useCallback, useRef, useState } from "react";
import { DEFAULT_ADMISSION_CAMPAIGN } from "@/data/admissions/exam";
import { getAdmissionCampaign } from "@/helpers/getAdmissionCampaign";
import { useLiveRefresh } from "@/hooks/globals/useLiveRefresh";

export function useAdmissionCampaign() {
  const [liveCampaign, setLiveCampaign] = useState(null);
  const lastRef = useRef("");

  const load = useCallback(async (signal) => {
    // Si el servicio no responde se conserva lo último mostrado (o el contenido base).
    const campaign = await getAdmissionCampaign(signal);
    if (signal.aborted) return;
    const serialized = JSON.stringify(campaign);
    if (serialized === lastRef.current) return;
    lastRef.current = serialized;
    setLiveCampaign(campaign);
  }, []);

  useLiveRefresh(load);

  return {
    campaign: liveCampaign ?? DEFAULT_ADMISSION_CAMPAIGN,
    isLive: Boolean(liveCampaign),
  };
}
