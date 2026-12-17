// @ts-check
import {getDestDir, absolutePath} from './paths.js';
import {PLATFORM} from './platform.js';
import {createTask} from './task.js';
import {readJSON, writeJSON} from './utils.js';

async function patchManifest(platform, debug) {
    const isMV3 = platform === PLATFORM.CHROMIUM_MV3;

    const manifest = await readJSON(absolutePath('src/manifest.json'));
    const manifestPatch = await readJSON(absolutePath(`src/manifest-${platform}.json`));
    const patched = {...manifest, ...manifestPatch};
    if (debug && isMV3) {
        patched.name = 'Phantom Dark MV3';
    }
    if (isMV3) {
        patched.browser_action = undefined;
    }
    if (debug) {
        patched.version = '1';
        patched.description = `Debug build, platform: ${platform}.`;
    }
    if (debug && isMV3) {
        patched.version_name = 'Debug';
    }
    return patched;
}

async function manifests({platforms, debug}) {
    const enabledPlatforms = Object.values(PLATFORM).filter((platform) => platforms[platform]);
    for (const platform of enabledPlatforms) {
        const manifest = await patchManifest(platform, debug);
        const destDir = getDestDir({debug, platform});
        await writeJSON(`${destDir}/manifest.json`, manifest);
    }
}

export default createTask('bundle-manifest', manifests);