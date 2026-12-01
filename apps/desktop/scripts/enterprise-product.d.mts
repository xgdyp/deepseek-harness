/** Stable application identifier for the independent WanWork product. */
export const WANWORK_APP_ID: 'com.whchem.wanwork'
/**
 * Read the existing enterprise build selection.
 * @param environment - Build environment; absence keeps the ordinary product.
 * @returns Whether this build selects WanWork.
 * @throws For an unsupported explicit selection.
 */
export function isWanWorkBuild(environment: NodeJS.ProcessEnv): boolean
