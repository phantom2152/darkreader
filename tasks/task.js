import {log} from './utils.js';

/** @typedef {import('./types').TaskOptions} TaskOptions */

class Task {
    /**
     * @param {string} name
     * @param {(options: TaskOptions) => void | Promise<void>} run
     */
    constructor(name, run) {
        this.name = name;
        this._run = run;
    }

    /**
     * @param {TaskOptions} options
     */
    async run(options) {
        const start = Date.now();
        await this._run(options);
        log(`${this.name} (${(Date.now() - start).toFixed(0)}ms)`);
    }
}

/**
 * @param {string} name
 * @param {(options: TaskOptions) => void | Promise<any>} run
 */
export function createTask(name, run) {
    return new Task(name, run);
}

/**
 * @param {Task[]} tasks
 * @param {TaskOptions} options
 */
export async function runTasks(tasks, options) {
    for (const task of tasks) {
        try {
            await task.run(options);
        } catch (err) {
            log.error(`${task.name} error\n${err.stack || err}`);
            throw err;
        }
    }
}