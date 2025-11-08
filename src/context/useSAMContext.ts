import { useContext } from "react";
import { SAMContext } from "./SAMContext";

export const useSAMContext = () => {
  const context = useContext(SAMContext);
  if (!context) {
    throw new Error("useSAMContext must be used within a SAMProvider");
  }
  return context;
};
