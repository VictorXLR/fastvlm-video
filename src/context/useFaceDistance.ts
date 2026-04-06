import { useContext } from "react";
import { FaceDistanceContext } from "../context/FaceDistanceContext";

export function useFaceDistance() {
  const context = useContext(FaceDistanceContext);
  if (!context) {
    throw new Error(
      "useFaceDistance must be used within a FaceDistanceProvider",
    );
  }
  return {
    ...context,
    toggle: context.toggle,
  };
}
