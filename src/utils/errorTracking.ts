import { getFunctions, httpsCallable } from "firebase/functions";

/**
 * Gets error statistics from the backend (admin only)
 */
export async function getMarketplaceErrorStats(
  functionName: string,
  hoursBack: number = 24
): Promise<{
  totalErrors: number;
  errorsByType: Record<string, number>;
  criticalErrors: number;
  rollbackCount: number;
  timeRange: string;
}> {
  try {
    const functions = getFunctions();
    const getStatsFn = httpsCallable(functions, "getMarketplaceErrorStats");
    const result = await getStatsFn({ functionName, hoursBack });
    return result.data as any;
  } catch (error) {
    console.error("Failed to fetch error stats:", error);
    return {
      totalErrors: 0,
      errorsByType: {},
      criticalErrors: 0,
      rollbackCount: 0,
      timeRange: `${hoursBack} hours`,
    };
  }
}
