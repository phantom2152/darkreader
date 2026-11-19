// @ts-check
import {getDestDir} from './paths.js';
import {PLATFORM} from './platform.js';
import {createTask} from './task.js';
import {copyFile, getPaths} from './utils.js';

/** @typedef {import('./types.d.ts').CopyEntry} CopyEntry */

/** @type {CopyEntry[]} */
const copyEntries = [
    {path: 'config'},
    {path: 'icons'},
    {path: 'ui/assets'},
];

/**
 * @param {string} srcDir
 * @param {CopyEntry[]} copyEntries
 * @returns {ReturnType<typeof createTask>}
 */
export function createCopyTask(srcDir, copyEntries) {
    /** @type {(path: string) => string} */
    const getCwdPath = (srcPath) => {
        return srcPath.substring(srcDir.length + 1);
    };

    /** @type {(path: string, options: {debug: boolean; platform: any}) => Promise<void>} */
    const copyEntry = async (path, {debug, platform}) => {
        const cwdPath = getCwdPath(path);
        const destDir = getDestDir({debug, platform});
        const src = `${srcDir}/${cwdPath}`;
        const dest = `${destDir}/${cwdPath}`;
        await copyFile(src, dest);
    };

    const copyAll = async ({platforms, debug}) => {
        const promises = [];
        const enabledPlatforms = Object.values(PLATFORM).filter((platform) => platforms[platform]);
        for (const entry of copyEntries) {
            if (entry.platforms && !entry.platforms.some((platform) => platforms[platform])) {
                continue;
            }
            const files = await getPaths(`${srcDir}/${entry.path}`);
            for (const file of files) {
                for (const platform of enabledPlatforms) {
                    if (entry.platforms === undefined || entry.platforms.includes(platform)) {
                        promises.push(copyEntry(file, {debug, platform}));
                    }
                }
            }
        }
        await Promise.all(promises);
    };

    return createTask('copy', copyAll);
}

export default createCopyTask('src', copyEntries);