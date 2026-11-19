// @ts-check
import fs from 'node:fs/promises';

import {getDestDir, absolutePath} from './paths.js';
import {PLATFORM} from './platform.js';
import {createTask} from './task.js';
import {readFile, writeFile} from './utils.js';

const srcLocalesDir = 'src/_locales';

/** @typedef {Record<string, {message: string}>} LocaleMessages */

/** @type {(filePath: string) => Promise<LocaleMessages>} */
async function localeFileToJson(filePath) {
    let file = await readFile(filePath);
    file = file.replace(/^#.*?$/gm, '');

    /** @type {LocaleMessages} */
    const messages = {};

    const regex = /@([a-z0-9_]+)/ig;
    let match;
    while ((match = regex.exec(file))) {
        const messageName = match[1];
        const messageStart = match.index + match[0].length;
        let messageEnd = file.indexOf('@', messageStart);
        if (messageEnd < 0) {
            messageEnd = file.length;
        }
        messages[messageName] = {
            message: file.substring(messageStart, messageEnd).trim(),
        };
    }

    return messages;
}

/** @type {(localesDir: string, code: string) => Promise<string>} */
async function mergeLocale(localesDir, code) {
    /** @type {LocaleMessages} */
    let result = {};

    /** @type {(dir: string) => Promise<void>} */
    const walk = async (dir) => {
        const dirFiles = [];
        const dirDirs = [];
        const paths = await fs.readdir(dir);
        for (const path of paths) {
            const stat = await fs.stat(`${dir}/${path}`);
            if (stat.isDirectory()) {
                dirDirs.push(path);
            } else {
                dirFiles.push(path);
            }
        }
        const localeFiles = dirFiles.filter((f) => f.split('.').at(-2) === code);
        for (const localeFile of localeFiles) {
            const messages = await localeFileToJson(`${dir}/${localeFile}`);
            result = {...result, ...messages};
        }
        for (const folder of dirDirs) {
            await walk(`${dir}/${folder}`);
        }
    };

    await walk(localesDir);
    return JSON.stringify(result, null, 4);
}

async function bundleLocales(srcLocalesDir, {platforms, debug}) {
    const absoluteSrcLocalesDir = absolutePath(srcLocalesDir);
    const list = await fs.readdir(absoluteSrcLocalesDir);
    for (const name of list) {
        if (!name.endsWith('.config')) {
            continue;
        }
        const code = /** @type {string} */(name.split('.').at(-2));
        const locale = await mergeLocale(absoluteSrcLocalesDir, code);
        const fileName = name.substring(name.lastIndexOf('/') + 1);
        await writeFiles(locale, fileName, {platforms, debug});
    }
}

async function writeFiles(data, fileName, {platforms, debug}){
    const locale = fileName.substring(0, fileName.lastIndexOf('.')).replace('-', '_');
    const getOutputPath = (dir) => `${dir}/_locales/${locale}/messages.json`;
    const enabledPlatforms = Object.values(PLATFORM).filter((platform) => platforms[platform]);
    for (const platform of enabledPlatforms) {
        const dir = getDestDir({debug, platform});
        await writeFile(getOutputPath(dir), data);
    }
}

/**
 * @param {string} srcLocalesDir
 * @returns {ReturnType<typeof createTask>}
 */
export function createBundleLocalesTask(srcLocalesDir) {
    return createTask(
        'bundle-locales',
        (options) => bundleLocales(srcLocalesDir, options),
    );
}

export default createBundleLocalesTask(srcLocalesDir);
