import React from "react";
import { hairApi } from "../api/endpoints";
import { CareTrackerPage } from "../components/care/CareTrackerPage";

export const HairCarePage = () => {
  return <CareTrackerPage domain="hair" apiClient={hairApi} />;
};

export default HairCarePage;
