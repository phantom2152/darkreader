// @ts-check
import process from 'node:process';

import bundleCSS from './bundle-css.js';
import bundleHTML from './bundle-html.js';
import bundleJS from './bundle-js.js';
import bundleLocales from './bundle-locales.js';
import bundleManifest from './bundle-manifest.js';
import clean from './clean.js';
import codeStyle from './code-style.js';
import copy from './copy.js';
import saveLog from './log.js';
import {PLATFORM} from './platform.js';
import * as reload from './reload.js';
import {runTasks} from './task.js';
import {log} from './utils.js';
import zip from './zip.js';

const standardTask = [
    clean,
    bundleHTML,
    bundleJS,
    bundleCSS,
    bundleLocales,
    bundleManifest,
    copy,
    saveLog,
];

const buildTask = [
    ...standardTask,
    codeStyle,
    zip,
];

const VALID_FLAGS = [
    '--chrome-mv3',
    '--firefox',
    '--release',
    '--debug',
    '--watch',
    '--log-info',
    '--log-warn',
    '--log-assert',
    '--test',
];

function printHelp() {
    console.log([
        'Usage: node tasks/build.js [flags]',
        '',
        'Targets (default: both):',
        '  --chrome-mv3   Chromium MV3',
        '  --firefox      Firefox MV2',
        '',
        'Build type (at least one required):',
        '  --release      Release build, prettified and zipped to build/release/',
        '  --debug        Debug build to build/debug/',
        '  --watch        Incremental debug build',
    ].join('\n'));
}

async function build({platforms, debug, watch, log: logging, test}) {
    log.ok('BUILD');
    try {
        await runTasks(debug ? standardTask : buildTask, {platforms, debug, watch, log: logging, test, version: false});
        if (watch) {
            standardTask.forEach((task) => task.watch(platforms));
            reload.reload({type: reload.FULL});
            log.ok('Watching...');
        } else {
            log.ok('MISSION PASSED! RESPECT +');
        }
    } catch (err) {
        console.log(err);
        log.error(`MISSION FAILED!`);
        process.exit(13);
    }
}

async function run({release, debug, platforms, watch, log: logging, test}) {
    if (release) {
        await build({platforms, debug: false, watch: false, log: null, test: false});
    }
    if (debug) {
        await build({platforms, debug, watch, log: logging, test});
    }
}

function getParams(args) {
    const invalid = args.filter((arg) => !VALID_FLAGS.includes(arg));
    if (invalid.length > 0 || !(args.includes('--release') || args.includes('--debug'))) {
        invalid.forEach((flag) => log.error(`Invalid flag ${flag}`));
        printHelp();
        process.exit(1);
    }

    /** @type {Record<string, string>} */
    const argMap = {
        '--chrome-mv3': PLATFORM.CHROMIUM_MV3,
        '--firefox': PLATFORM.FIREFOX_MV2,
    };
    /** @type {Record<string, boolean>} */
    const platforms = {
        [PLATFORM.CHROMIUM_MV3]: false,
        [PLATFORM.FIREFOX_MV2]: false,
    };
    let anySelected = false;
    for (const arg of args) {
        if (argMap[arg]) {
            platforms[argMap[arg]] = true;
            anySelected = true;
        }
    }
    if (!anySelected) {
        Object.keys(platforms).forEach((platform) => platforms[platform] = true);
    }

    const release = args.includes('--release');
    const debug = args.includes('--debug');
    const watch = args.includes('--watch');
    const logInfo = watch && args.includes('--log-info');
    const logWarn = watch && args.includes('--log-warn');
    const logAssert = watch && args.includes('--log-assert');
    const logLevel = logWarn ? 'warn' : (logInfo ? 'info' : (logAssert ? 'assert' : null));
    const test = args.includes('--test');

    return {release, debug, platforms, watch, log: logLevel, test};
}

run(getParams(process.argv.slice(2)));