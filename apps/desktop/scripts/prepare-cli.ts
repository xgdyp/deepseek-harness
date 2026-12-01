/** Package terminal launch scripts that reuse the installed Electron runtime. */

import { chmodSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Copy the platform launcher into the application's public command directory.
 * @param destination - Physical runtime/cli directory prepared for the application.
 * @param platform - Target Desktop operating system.
 * @param enterprise - Whether the private launcher targets WanWork and its separate default home.
 */
export function prepareDesktopCli(destination: string, platform: 'darwin' | 'win32', enterprise = false): void {
  const name = platform === 'win32' ? 'dsh.cmd' : 'dsh'
  const command = join(destination, 'bin', name)
  mkdirSync(join(destination, 'bin'), { recursive: true })
  copyFileSync(join(import.meta.dirname, '..', 'cli', name), command)
  if (enterprise) {
    const text = readFileSync(command, 'utf8').replaceAll('DeepSeek Harness', 'WanWork')
    const configured = platform === 'win32'
      ? text.replace('set "ELECTRON_RUN_AS_NODE=1"', 'if not defined DSH_HOME set "DSH_HOME=%USERPROFILE%\\.wanwork"\nset "ELECTRON_RUN_AS_NODE=1"')
      : text.replace('set -e', 'set -e\nexport DSH_HOME="${DSH_HOME:-$HOME/.wanwork}"')
    writeFileSync(command, configured)
  }
  if (platform === 'darwin') chmodSync(command, 0o755)
}
