import {m} from 'malevic';

import type {ViewProps} from '../../../definitions';

import {AppVersion} from './version';

export function AboutTab(_props: ViewProps): Malevic.Child {
    return <div class="settings-tab about-tab">
        <AppVersion />
    </div>;
}