/**
 * Appends the keyboard shortcut to the toolbar tooltips of the Toast UI editor.
 *
 * The tooltips are rendered by the editor itself from its i18n dictionary
 * (`i18n.get('Bold')` and friends) at the moment the toolbar is built, so it is
 * enough to override the dictionary entries before the first editor instance is
 * created.
 *
 * The shortcuts below mirror the keymaps the editor really registers (see the
 * `keymaps()` methods of the individual markdown/wysiwyg commands); toolbar
 * items without a keymap (heading, table, link, image, scroll sync) are left
 * untouched.
 */

const MOD = 'Mod';
const ALT = 'Alt';
const SHIFT = 'Shift';

// i18n key => the editor's own label + the shortcut as [modifiers..., key]
const ITEMS = {
    'Bold': { label: 'Bold', keys: [MOD, 'B'] },
    'Italic': { label: 'Italic', keys: [MOD, 'I'] },
    'Strike': { label: 'Strike', keys: [MOD, 'S'] },
    'Code': { label: 'Inline code', keys: [MOD, SHIFT, 'C'] },
    'Insert CodeBlock': { label: 'Insert codeBlock', keys: [MOD, SHIFT, 'P'] },
    'Line': { label: 'Line', keys: [MOD, 'L'] },
    'Blockquote': { label: 'Blockquote', keys: [ALT, 'Q'] },
    'Unordered list': { label: 'Unordered list', keys: [MOD, 'U'] },
    'Ordered list': { label: 'Ordered list', keys: [MOD, 'O'] },
    // only bound in markdown mode
    'Task': { label: 'Task', keys: [ALT, 'T'] },
    'Indent': { label: 'Indent', keys: ['Tab'] },
    'Outdent': { label: 'Outdent', keys: [SHIFT, 'Tab'] },
};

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
