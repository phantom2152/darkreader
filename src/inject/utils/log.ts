declare const __DEBUG__: boolean;

export function logInfo(...args: any[]): void {
    if (__DEBUG__) {
        console.info('DARK READER', ...args);
    }
}

export function logWarn(...args: any[]): void {
    if (__DEBUG__) {
        // console.warn is slow in Chrome
        console.log('DARK READER', ...args);
    }
}

export function logInfoCollapsed(title: string, ...args: any[]): void {
    if (__DEBUG__) {
        console.groupCollapsed(`DARK READER ${title}`);
        console.log(...args);
        console.groupEnd();
    }
}

export function ASSERT(description: string, condition: (() => boolean) | any): void {
    if (__DEBUG__ && ((typeof condition === 'function' && !condition()) || !condition)) {
        console.assert(false, 'DARK READER', description);
    }
}