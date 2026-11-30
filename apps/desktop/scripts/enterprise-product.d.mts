/** Stable application identifier for the independent WanDSH product. */
export const WANDSH_APP_ID: 'com.wandsh.desktop'
/**
 * Read the existing enterprise build selection.
 * @param environment - Build environment; absence keeps the ordinary product.
 * @returns Whether this build selects WanDSH.
 * @throws For an unsupported explicit selection.
 */
export function isWanDSHBuild(environment: NodeJS.ProcessEnv): boolean
