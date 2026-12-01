import { afterEach, describe, expect, it, vi } from 'vitest';
import { resetGlobals } from './test-helpers';

const modules = import.meta.glob(['./**/*.ts', '!./**/*.spec.ts', '!./**/*.d.ts', '!./test-helpers.ts']);

describe('source files', () => {

    afterEach(() => {
        resetGlobals();
    });

    it('are found by this test', () => {
        expect(Object.keys(modules)).toContain('./ch5-resync/ch5-resync.ts');
        expect(Object.keys(modules).length).toBeGreaterThan(40);
    });

    // Known quirk: the translation factory creates a listener while it loads, and the listener file leads back to
    // the factory, so the listener file cannot go first. The package entry point never loads it first.
    const NEEDS_ANOTHER_FILE_FIRST = ['./ch5-core/ch5-translation-listeners.ts'];

    // Several files refer to each other. That only works when none of them needs the other while loading.
    it.each(Object.keys(modules).filter(path => !NEEDS_ANOTHER_FILE_FIRST.includes(path)))('%s can be the first file loaded', async (path) => {
        vi.resetModules();
        await expect(modules[path]()).resolves.toBeDefined();
    });

    it.each(NEEDS_ANOTHER_FILE_FIRST)('%s cannot be the first file loaded', async (path) => {
        vi.resetModules();
        await expect(modules[path]()).rejects.toThrow(TypeError);
    });
});
