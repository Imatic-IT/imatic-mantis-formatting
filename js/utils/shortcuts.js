/**
 * Keyboard shortcuts of the Toast UI editor: the tooltips that advertise them
 * and a guard that keeps them away from the browser.
 *
 * The editor registers its shortcuts as ProseMirror keymaps (see the
 * `keymaps()` methods of the individual markdown/wysiwyg commands). ProseMirror
 * only calls `preventDefault()` when the command succeeds, so whenever a command
 * returns false (cursor at a position where the block cannot be changed, editor
 * in a mode that does not bind the key) the keystroke falls through to the
 * browser: Ctrl+S saves the page, Ctrl+L jumps to the address bar, Ctrl+Shift+P
 * prints. `installShortcutGuard()` therefore cancels the browser action for
 * every editor shortcut while the editor is focused. It does so in the bubble
 * phase, after ProseMirror has run the command: ProseMirror ignores a keydown
 * that is already `defaultPrevented`, so cancelling it first kills the shortcut.
 *
 * The editor's own code block shortcut, Ctrl+Shift+P, opens a private window in
 * Firefox, where it is reserved and cannot be overridden by the page. The guard
 * binds Ctrl+Shift+B instead (B as in "block", next to Ctrl+Shift+C for inline
 * code) and keeps Ctrl+Shift+P as a silent alias where the browser allows it.
 *
 * Only Tab / Shift+Tab are left alone: they are no browser shortcuts, and
 * swallowing them would trap keyboard focus inside the editor.
 */

const MOD = 'Mod';
const ALT = 'Alt';
const SHIFT = 'Shift';

// i18n key => the editor's own label + the shortcut as [modifiers..., key].
// Toolbar items without a keymap (heading, table, link, image, scroll sync) are
// left untouched.
const ITEMS = {
    'Bold': { label: 'Bold', keys: [MOD, 'B'] },
    'Italic': { label: 'Italic', keys: [MOD, 'I'] },
    'Strike': { label: 'Strike', keys: [MOD, 'S'] },
    'Code': { label: 'Inline code', keys: [MOD, SHIFT, 'C'] },
    'Insert CodeBlock': { label: 'Insert codeBlock', keys: [MOD, SHIFT, 'B'], command: 'codeBlock' },
    'Line': { label: 'Line', keys: [MOD, 'L'] },
    'Blockquote': { label: 'Blockquote', keys: [ALT, 'Q'] },
    'Unordered list': { label: 'Unordered list', keys: [MOD, 'U'] },
    'Ordered list': { label: 'Ordered list', keys: [MOD, 'O'] },
    // only bound in markdown mode
    'Task': { label: 'Task', keys: [ALT, 'T'] },
    'Indent': { label: 'Indent', keys: ['Tab'] },
    'Outdent': { label: 'Outdent', keys: [SHIFT, 'Tab'] },
};

// Shortcuts the editor binds itself but the tooltips do not advertise.
const HIDDEN = [
    { keys: [MOD, SHIFT, 'P'], command: 'codeBlock' }, // the editor's original code block shortcut
    { keys: [MOD, SHIFT, 'X'] }, // toggle task (markdown mode)
];

// a browser shortcut always involves Ctrl/Cmd or Alt; Shift alone is just typing
const BROWSER_MODIFIERS = [MOD, ALT];

function isMac() {
    const platform = (navigator.userAgentData && navigator.userAgentData.platform)
        || navigator.platform
        || navigator.userAgent
        || '';

    return /mac|iphone|ipad|ipod/i.test(platform);
}

function formatShortcut(keys, mac) {
    return keys
        .map(key => {
            if (key === MOD) return mac ? '⌘' : 'Ctrl';
            if (key === ALT) return mac ? '⌥' : 'Alt';
            if (key === SHIFT) return mac ? '⇧' : 'Shift';
            return key;
        })
        .join(mac ? '' : '+');
}

/**
 * Whether the keydown event is exactly the given shortcut.
 *
 * Letters are matched by `event.code`, so the shortcut does not depend on the
 * keyboard layout. Modifiers are matched exactly: Ctrl+B is not Ctrl+Shift+B,
 * and Ctrl+Alt+B (AltGr+B on a Czech layout, which types "{") is not Ctrl+B.
 */
function matches(event, keys, mac) {
    const key = keys[keys.length - 1];
    const wanted = {
        ctrlKey: !mac && keys.includes(MOD),
        metaKey: mac && keys.includes(MOD),
        altKey: keys.includes(ALT),
        shiftKey: keys.includes(SHIFT),
    };

    if (Object.keys(wanted).some(name => Boolean(event[name]) !== wanted[name])) {
        return false;
    }

    return /^[A-Z]$/.test(key) ? event.code === `Key${key}` : event.code === key;
}

/**
 * @param {Object} Editor the Toast UI Editor class
 */
export function applyShortcutTooltips(Editor) {
    const mac = isMac();

    const dictionary = Object.keys(ITEMS).reduce((acc, key) => {
        const item = ITEMS[key];
        acc[key] = `${item.label} (${formatShortcut(item.keys, mac)})`;

        return acc;
    }, {});

    Editor.setLanguage(['en', 'en-US'], dictionary);
}

/**
 * @param {Object} editor the Toast UI Editor instance
 * @param {HTMLElement} container the element the editor was rendered into
 */
export function installShortcutGuard(editor, container) {
    const mac = isMac();
    const shortcuts = Object.values(ITEMS)
        .concat(HIDDEN)
        .filter(item => item.keys.some(key => BROWSER_MODIFIERS.includes(key)));

    const owned = shortcuts.filter(item => item.command);
    const guarded = shortcuts.filter(item => !item.command);
    const inEditor = event => event.target instanceof Element
        && Boolean(event.target.closest('.ProseMirror'));

    // capture phase: shortcuts executed here instead of by the editor's own keymap
    container.addEventListener('keydown', event => {
        if (!inEditor(event)) {
            return;
        }

        const shortcut = owned.find(item => matches(event, item.keys, mac));
        if (!shortcut) {
            return;
        }

        event.preventDefault();
        event.stopPropagation();
        editor.exec(shortcut.command);
    }, true);

    // bubble phase: ProseMirror has had its turn, only the browser action is left
    // to cancel. Cancelling earlier would disable the shortcut altogether, because
    // ProseMirror ignores a keydown that is already defaultPrevented.
    container.addEventListener('keydown', event => {
        if (inEditor(event) && guarded.some(item => matches(event, item.keys, mac))) {
            event.preventDefault();
        }
    });
}
