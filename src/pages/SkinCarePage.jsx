import React from "react";
import { skinApi } from "../api/endpoints";
import { CareTrackerPage } from "../components/care/CareTrackerPage";

export const SkinCarePage = () => {
  return <CareTrackerPage domain="skin" apiClient={skinApi} />;
};

export default SkinCarePage;
