// @ts-check
import path from 'node:path';

import less from 'less';

import {getDestDir, absolutePath} from './paths.js';
import {PLATFORM} from './platform.js';
import {createTask} from './task.js';
import {readFile, writeFile} from './utils.js';

/** @typedef {import('./types.d.ts').CSSEntry} CSSEntry */

/** @type {CSSEntry[]} */
const cssEntries = [
    {
        src: 'src/ui/devtools/style.less',
        dest: 'ui/devtools/style.css',
    },
    {
        src: 'src/ui/options/style.less',
        dest: 'ui/options/style.css',
    },
    {
        src: 'src/ui/popup/style.less',
        dest: 'ui/popup/style.css',
    },
    {
        src: 'src/ui/stylesheet-editor/style.less',
        dest: 'ui/stylesheet-editor/style.css',
    },
];

async function bundleCSSEntry(/** @type {CSSEntry} */entry) {
    const src = absolutePath(entry.src);
    const srcDir = path.dirname(src);

    let input = await readFile(src);
    // Strip Plus-only styles
    const startToken = '/* @plus-start */';
    const endToken = '/* @plus-end */';
    const startIndex = input.indexOf(startToken);
    const endIndex = input.indexOf(endToken, startIndex);
    if (startIndex >= 0 && endIndex >= 0) {
        input = input.substring(0, startIndex) + input.substring(endIndex + endToken.length);
    }

    const output = await less.render(input, {paths: [srcDir], math: 'always'});
    return output.css;
}

const bundleCSS = async ({platforms, debug}) => {
    for (const entry of cssEntries) {
        const css = await bundleCSSEntry(entry);
        for (const platform of Object.values(PLATFORM)) {
            if (platforms[platform]) {
                await writeFile(`${getDestDir({debug, platform})}/${entry.dest}`, css);
            }
        }
    }
};

export default createTask('bundle-css', bundleCSS);