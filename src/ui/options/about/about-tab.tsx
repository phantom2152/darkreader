import {m} from 'malevic';

import type {ViewProps} from '../../../definitions';

import {AppVersion} from './version';

export function AboutTab(_props: ViewProps): Malevic.Child {
    return <div class="settings-tab about-tab">
        <img class="about-tab__logo" src="../assets/images/darkreader-icon-256x256.png" alt="Phantom Dark" />
        <p class="about-tab__title">Phantom Dark</p>
        <AppVersion />
        <p>
            By <a href="https://github.com/phantom2152" target="_blank" rel="noopener noreferrer">phantom2152</a>
            {' · '}
            <a href="https://github.com/phantom2152/darkreader" target="_blank" rel="noopener noreferrer">Source code</a>
        </p>
        <p>
            Based on <a href="https://github.com/darkreader/darkreader" target="_blank" rel="noopener noreferrer">Dark Reader</a> (MIT license)
        </p>
    </div>;
}
