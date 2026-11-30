/** Build-owned identity of the independent WanDSH distribution. */
export const WANDSH_APP_ID = 'com.wandsh.desktop'

/**
 * Resolve the enterprise product from the existing build selection.
 * @param {NodeJS.ProcessEnv} environment Build environment.
 * @returns {boolean} Whether this build is WanDSH.
 * @throws For an unsupported explicit selection.
 */
export function isWanDSHBuild(environment) {
  const value = environment.DSH_DESKTOP_ENTERPRISE_PATCH
  if (value === undefined) return false
  if (value !== '1') throw new Error('DSH_DESKTOP_ENTERPRISE_PATCH must be 1 when set')
  return true
}
