/** Build-owned identity of the independent WanWork distribution. */
export const WANWORK_APP_ID = 'com.whchem.wanwork'

/**
 * Resolve the enterprise product from the existing build selection.
 * @param {NodeJS.ProcessEnv} environment Build environment.
 * @returns {boolean} Whether this build is WanWork.
 * @throws For an unsupported explicit selection.
 */
export function isWanWorkBuild(environment) {
  const value = environment.DSH_DESKTOP_ENTERPRISE_PATCH
  if (value === undefined) return false
  if (value !== '1') throw new Error('DSH_DESKTOP_ENTERPRISE_PATCH must be 1 when set')
  return true
}
