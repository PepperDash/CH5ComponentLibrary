import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLib, resetGlobals, TLib } from '../../test-helpers';

describe('subscribeStateScript', () => {
    let C: TLib['CrComLib'];

    beforeEach(async () => {
        C = (await loadLib()).CrComLib;
    });

    afterEach(() => {
        vi.useRealTimers();
        resetGlobals();
        delete (globalThis as any).__scriptSideEffect;
    });

    it('returns numbered keys', () => {
        expect(C.subscribeStateScript('1', vi.fn() as any)).toBe('ch5SubSigScript-1');
        expect(C.subscribeStateScript('1', vi.fn() as any)).toBe('ch5SubSigScript-2');
        expect(C.generateSubSigScriptKey()).toBe('ch5SubSigScript-3');
    });

    it('delivers the default value while a signal in the template has no value yet', () => {
        const cb = vi.fn();
        C.subscribeStateScript("'Hello {{s.name}}'", cb as any, 'nobody');
        expect(cb).toHaveBeenLastCalledWith('nobody');
    });

    it('delivers the text "undefined" when there is no default value', () => {
        const cb = vi.fn();
        C.subscribeStateScript("'Hello {{s.name}}'", cb as any);
        expect(cb).toHaveBeenLastCalledWith('undefined');
    });

    it('fills in the signal values and evaluates the result as JavaScript', () => {
        const cb = vi.fn();
        C.publishEvent('s', 'name', 'World');
        C.publishEvent('n', 'a', 2);
        C.publishEvent('n', 'b', 3);
        C.publishEvent('b', 'on', true);

        C.subscribeStateScript("'Hello {{s.name}}'", cb as any, 'dflt');
        expect(cb).toHaveBeenLastCalledWith('Hello World');

        C.subscribeStateScript('{{n.a}} + {{n.b}} * {{n.a}}', cb as any, 'dflt');
        expect(cb).toHaveBeenLastCalledWith(8);

        C.subscribeStateScript("{{b.on}} ? 'yes' : 'no'", cb as any, 'dflt');
        expect(cb).toHaveBeenLastCalledWith('yes');
    });

    it('calls back once per token while subscribing, once more at the end, and then on every update', () => {
        const cb = vi.fn();
        C.publishEvent('n', 'a', 1);
        C.publishEvent('n', 'b', 1);
        C.subscribeStateScript('{{n.a}} + {{n.b}} + {{n.a}}', cb as any, 'dflt');
        expect(cb.mock.calls).toEqual([[3], [3], [3]]);

        C.publishEvent('n', 'a', 5);
        expect(cb.mock.calls).toEqual([[3], [3], [3], [11]]);
    });

    it('reads join numbers from "fb<number>"', () => {
        const cb = vi.fn();
        C.subscribeStateScript('{{n.12}} * 2', cb as any, 'dflt');
        expect(cb).toHaveBeenLastCalledWith('dflt');
        C.bridgeReceiveIntegerFromNative('12', 21);
        expect(cb).toHaveBeenLastCalledWith(42);
    });

    it('supports dots and underscores in signal names', () => {
        const cb = vi.fn();
        C.publishEvent('s', 'room.display_1.name', 'TV');
        C.subscribeStateScript("'{{s.room.display_1.name}}'", cb as any, 'dflt');
        expect(cb).toHaveBeenLastCalledWith('TV');
    });

    it('ignores tokens of other types, and then fails to evaluate the template', () => {
        expect(() => C.subscribeStateScript('{{o.thing}}', vi.fn() as any, 'dflt')).toThrow(SyntaxError);
    });

    it('evaluates a template without tokens once', () => {
        const cb = vi.fn();
        C.subscribeStateScript('1 + 1', cb as any, 'dflt');
        expect(cb.mock.calls).toEqual([[2]]);
    });

    it('does not evaluate when the template equals the default value', () => {
        const cb = vi.fn();
        C.subscribeStateScript('not javascript', cb as any, 'not javascript');
        expect(cb.mock.calls).toEqual([['not javascript']]);
    });

    it('tolerates a missing callback', () => {
        expect(() => C.subscribeStateScript('1', undefined as any)).not.toThrow();
    });

    it('records its subscriptions and unsubscribeStateScript ends them', () => {
        const cb = vi.fn();
        C.publishEvent('n', 'a', 1);
        const key = C.subscribeStateScript('{{n.a}} + {{n.7}}', cb as any, 'dflt');
        expect(C.subscribeStateScriptSigSubs[key]).toEqual([
            { sigName: 'a', sigType: 'n', sigSub: 'a-00001' },
            { sigName: 'fb7', sigType: 'n', sigSub: 'fb7-00001' },
        ]);

        cb.mockClear();
        C.unsubscribeStateScript(key);
        C.publishEvent('n', 'a', 2);
        C.bridgeReceiveIntegerFromNative('7', 2);
        expect(cb).not.toHaveBeenCalled();
    });

    it('removes the record when unsubscribing and ignores unknown keys', () => {
        const key = C.subscribeStateScript('{{n.a}}', vi.fn() as any, 'dflt');
        C.unsubscribeStateScript(key);
        expect(C.subscribeStateScriptSigSubs).not.toHaveProperty(key);
        expect(() => C.unsubscribeStateScript(key)).not.toThrow();
        expect(() => C.unsubscribeStateScript('nope')).not.toThrow();
    });

    it('returns the filled-in text without evaluating it when that text equals the default value', () => {
        const cb = vi.fn();
        C.publishEvent('n', 'a', 5);
        C.subscribeStateScript('{{n.a}}', cb as any, '5');
        expect(cb).toHaveBeenLastCalledWith('5');
    });

    describe('signal values are data, never code', () => {
        const NASTY = [
            "' + (globalThis.__scriptSideEffect = 1) + '",
            '" + (globalThis.__scriptSideEffect = 1) + "',
            '` + (globalThis.__scriptSideEffect = 1) + `',
            '${globalThis.__scriptSideEffect = 1}',
            'globalThis.__scriptSideEffect = 1',
            '\\',
            "\\' + (globalThis.__scriptSideEffect = 1) + '",
            'line one\nline two\r\u2028\u2029',
            '*/ globalThis.__scriptSideEffect = 1 /*',
            "$& $' $1 $$",
            'caf\u00e9 \ud83d\ude00 a_b',
        ];

        afterEach(() => {
            // errors thrown inside signal callbacks are reported by rxjs on a timer
            vi.clearAllTimers();
        });

        it('accepts a string value that contains the quote used in the template', () => {
            vi.useFakeTimers();
            const cb = vi.fn();
            C.publishEvent('s', 'name', "O'Brien");
            C.subscribeStateScript("'Hello {{s.name}}'", cb as any, 'dflt');
            expect(cb).toHaveBeenLastCalledWith("Hello O'Brien");
            expect(() => vi.runAllTimers()).not.toThrow();
        });

        it.each([
            ['single quotes', "'Hello {{s.name}}!'"],
            ['double quotes', '"Hello {{s.name}}!"'],
            ['backticks', '`Hello {{s.name}}!`'],
            ['a string inside a ${} part', "`${ 'Hello {{s.name}}' }!`"],
            ['a string after a quote in a comment', "/* it's */ 'Hello {{s.name}}!'"],
            ['a string after a quote in a regular expression', "'Hello {{s.name}}!'.replace(/'~/g, '')"],
        ])('shows any string value unchanged in %s', (_where, template) => {
            vi.useFakeTimers();
            const cb = vi.fn();
            C.subscribeStateScript(template, cb as any, 'dflt');
            NASTY.forEach(value => {
                C.publishEvent('s', 'name', value);
                expect(cb).toHaveBeenLastCalledWith(`Hello ${value}!`);
            });
            expect(() => vi.runAllTimers()).not.toThrow();
            expect((globalThis as any).__scriptSideEffect).toBeUndefined();
        });

        it.each([
            ['code', "'Hello ' + {{s.name}} + '!'"],
            ['a ${} part of a backtick string', "`Hello ${ {{s.name}} }`"],
            ['a comment', "1 // {{s.name}}"],
            ['a block comment', "1 /* {{s.name}} */"],
            ['a regular expression', "/{{s.name}}/.test('x')"],
            ['a call', "String({{s.name}})"],
        ])('never runs a string value used in %s', (_where, template) => {
            vi.useFakeTimers();
            C.publishEvent('s', 'name', '1');
            C.subscribeStateScript(template, vi.fn() as any, 'dflt');
            NASTY.forEach(value => {
                C.publishEvent('s', 'name', value);
                // a value that is not a single name or number makes the script fail; that is reported on a timer
                try { vi.runAllTimers(); } catch { /* expected */ }
            });
            expect((globalThis as any).__scriptSideEffect).toBeUndefined();
        });

        it('fails instead of running when a string value used in code is more than a name or number', () => {
            vi.useFakeTimers();
            const cb = vi.fn();
            C.publishEvent('s', 'x', '1');
            C.subscribeStateScript('{{s.x}} + 1', cb as any, 'dflt');
            cb.mockClear();
            C.publishEvent('s', 'x', '(globalThis.__scriptSideEffect = 1)');
            expect(cb).not.toHaveBeenCalled();
            expect(() => vi.runAllTimers()).toThrow(SyntaxError);
            expect((globalThis as any).__scriptSideEffect).toBeUndefined();
        });

        it('still reads a string value used in code as a number, true/false or a name', () => {
            const cb = vi.fn();
            C.publishEvent('s', 'num', '21');
            C.publishEvent('s', 'flag', 'false');
            C.publishEvent('s', 'key', 'volume');
            C.subscribeStateScript('{{s.num}} + 1', cb as any, 'dflt');
            expect(cb).toHaveBeenLastCalledWith(22);
            ([['2.5', 3.5], ['-3', -2], ['+3', 4], ['.5', 1.5], ['007', 8], ['-0.25', 0.75]] as const).forEach(([text, sum]) => {
                C.publishEvent('s', 'num', text);
                expect(cb, text).toHaveBeenLastCalledWith(sum);
            });
            C.subscribeStateScript("{{s.flag}} ? 'a' : 'b'", cb as any, 'dflt');
            expect(cb).toHaveBeenLastCalledWith('b');
            C.subscribeStateScript('({ volume: 5 }).{{s.key}}', cb as any, 'dflt');
            expect(cb).toHaveBeenLastCalledWith(5);
        });

        it('shows text that is a plain number unchanged inside a string', () => {
            const cb = vi.fn();
            C.subscribeStateScript("'{{s.num}}' + \"{{s.num}}\" + `{{s.num}}`", cb as any, 'dflt');
            ['2.5', '-3', '+3', '.5', '5.', '1e5', '1-1', '--1', '1.2.3'].forEach(text => {
                C.publishEvent('s', 'num', text);
                expect(cb, text).toHaveBeenLastCalledWith(text + text + text);
            });
        });

        it('no longer treats backslash sequences in a value as escapes', () => {
            const cb = vi.fn();
            C.publishEvent('s', 'name', 'a\\nb');
            C.subscribeStateScript("'{{s.name}}'", cb as any, 'dflt');
            expect(cb).toHaveBeenLastCalledWith('a\\nb');
        });
    });

    describe('templates', () => {
        beforeEach(() => {
            C.publishEvent('s', 'name', 'World');
            C.publishEvent('s', 'k', 'key');
            C.publishEvent('n', 'a', 2);
            C.publishEvent('n', 'b', 3);
            C.publishEvent('n', 'neg', -3);
            C.publishEvent('b', 'on', true);
        });

        const run = (template: string) => {
            const cb = vi.fn();
            C.subscribeStateScript(template, cb as any, 'dflt');
            return cb.mock.calls[cb.mock.calls.length - 1][0];
        };

        it('writes numbers and booleans into the script as they are', () => {
            expect(run('{{n.a}} - {{n.neg}}')).toBe(5);
            expect(run('{{n.a}}{{n.b}}')).toBe(23);
            expect(run('{{n.a}}.5 + 1{{n.a}} + {{n.a}}e2 + 0x{{n.a}}')).toBe(216.5);
            expect(run("'{{n.a}}{{n.neg}}'")).toBe('2-3');
            expect(run("'{{n.a}} and {{b.on}}'")).toBe('2 and true');
            expect(run('{{b.on}} && {{n.a}} > 1')).toBe(true);
            expect(run("/^.{{{n.a}}}$/.test('ab')")).toBe(true);
        });

        it('keeps a string with tokens a single string', () => {
            expect(run("'Hello {{s.name}}'.length")).toBe(11);
            expect(run("({ '{{s.k}}': 1, 'k{{n.a}}': 2 }).key")).toBe(1);
            expect(run("'<b>' + '{{s.name}}' + '</b>'")).toBe('<b>World</b>');
        });

        it('copes with quotes in comments, regular expressions and other strings', () => {
            expect(run("{{n.a}} > 1 /* it's big */ ? 'big {{s.name}}' : 'small'")).toBe('big World');
            expect(run("'{{s.name}}'.replace(/\"/g, '') + '{{s.k}}'")).toBe('Worldkey');
            expect(run("'It\\'s {{s.name}}'")).toBe("It's World");
            expect(run('`${ { v: {{n.a}} }.v } and {{s.name}} ${"{{s.name}}"}`')).toBe('2 and World World');
        });

        it('tells apart names that differ in one character', () => {
            C.publishEvent('s', 'a.b', 'dot');
            C.publishEvent('s', 'a_b', 'underscore');
            expect(run("'{{s.a.b}} {{s.a_b}} {{s.a.b}}'")).toBe('dot underscore dot');
        });

        it('leaves text that only looks like a token alone', () => {
            expect(run("'{{x.name}} {{ s.name }} {s.name}'")).toBe('{{x.name}} {{ s.name }} {s.name}');
        });

        it('can subscribe again after unsubscribing', () => {
            const cb = vi.fn();
            C.unsubscribeStateScript(C.subscribeStateScript('{{n.a}} + 1', cb as any, 'dflt'));
            const again = vi.fn();
            C.subscribeStateScript('{{n.a}} + 1', again as any, 'dflt');
            cb.mockClear();
            C.publishEvent('n', 'a', 9);
            expect(again).toHaveBeenLastCalledWith(10);
            expect(cb).not.toHaveBeenCalled();
        });
    });
});
