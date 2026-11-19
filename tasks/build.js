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
import {PLATFORM} from './platform.js';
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
];

const buildTask = [
    ...standardTask,
    codeStyle,
    zip,
];

const VALID_FLAGS = ['--chrome-mv3', '--firefox', '--release', '--debug'];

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
    ].join('\n'));
}

async function build({platforms, debug}) {
    log.ok('BUILD');
    try {
        await runTasks(debug ? standardTask : buildTask, {platforms, debug});
        log.ok('MISSION PASSED! RESPECT +');
    } catch (err) {
        console.log(err);
        log.error(`MISSION FAILED!`);
        process.exit(13);
    }
}

async function run({release, debug, platforms}) {
    if (release) {
        await build({platforms, debug: false});
    }
    if (debug) {
        await build({platforms, debug: true});
    }
}

function getParams(args) {
    const invalid = args.filter((arg) => !VALID_FLAGS.includes(arg));
    if (invalid.length > 0 || !(args.includes('--release') || args.includes('--debug'))) {
        invalid.forEach((flag) => log.error(`Invalid flag ${flag}`));
        printHelp();
        process.exit(1);
    }

    /** @type {Record<string, boolean>} */
    const platforms = {
        [PLATFORM.CHROMIUM_MV3]: args.includes('--chrome-mv3'),
        [PLATFORM.FIREFOX_MV2]: args.includes('--firefox'),
    };
    if (!platforms[PLATFORM.CHROMIUM_MV3] && !platforms[PLATFORM.FIREFOX_MV2]) {
        platforms[PLATFORM.CHROMIUM_MV3] = true;
        platforms[PLATFORM.FIREFOX_MV2] = true;
    }

    return {
        release: args.includes('--release'),
        debug: args.includes('--debug'),
        platforms,
    };
}

run(getParams(process.argv.slice(2)));