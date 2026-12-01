/** WanWork host-owned default data directories. */
import { join } from 'node:path'

/**
 * Select enterprise defaults while preserving an explicit Harness-home override.
 * @param home - Operating-system user home.
 * @param appData - Electron's platform application-data root.
 * @param explicitDshHome - Inherited DSH_HOME; undefined selects the enterprise default.
 * @returns Product-owned browser data and Harness home locations.
 */
export function enterpriseDataPaths(home: string, appData: string, explicitDshHome: string | undefined): {
  userData: string
  dshHome: string
} {
  return { userData: join(appData, 'WanWork'), dshHome: explicitDshHome ?? join(home, '.wanwork') }
}
