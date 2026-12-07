import Tribute from "tributejs";

/**
 * @mention completion for one editing surface, with the people given by the caller.
 *
 * This is the single implementation behind the editors of the issue pages (index.js,
 * which reads the people from the handler select) and behind other plugins, which reach
 * it as window.ImaticFormatting.attachMentions and bring their own list:
 *
 *   const detach = window.ImaticFormatting.attachMentions(root, users, { trigger: '@' });
 *
 * root   a Toast UI editor container (every .ProseMirror inside gets the completion,
 *        markdown and WYSIWYG), a contenteditable element, a textarea or an input
 * users  [{ username, name }] - `username` is inserted after the trigger, `name` is shown
 *        next to it and searched too
 * Returns a function that removes the completion again.
 *
 * With `separator` the field is a list of people instead of a text with mentions (the
 * "add monitors" input of the issue page): no trigger, the entry being typed completes
 * from its first letter and the pick is followed by the separator. The menu is at least
 * as wide as the field and the browser's own completion of the field is switched off.
 *
 *   window.ImaticFormatting.attachMentions(input, users, { separator: ',' });
 */

const MAX_ITEMS = 10;

function fold(text) {
    return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

/** Usernames starting with the typed text first, then names with a word starting with it. */
export function matchUsers(users, text) {
    const needle = fold(text);
    const byUsername = [];
    const byName = [];
    users.forEach((user) => {
        if (fold(user.username).indexOf(needle) === 0) {
            byUsername.push(user);
        } else if (fold(user.name).split(/[\s\-.]+/).some((word) => word.indexOf(needle) === 0)) {
            byName.push(user);
        }
    });
    return byUsername.concat(byName).slice(0, MAX_ITEMS);
}

function surfaces(root) {
    if (!root) {
        return [];
    }
    if (root.matches('textarea, input, [contenteditable="true"]')) {
        return [root];
    }
    return Array.from(root.querySelectorAll('.ProseMirror'));
}

function attachOne(element, users, trigger, separator) {
    if (element.__imaticMentions) {
        element.__imaticMentions();
    }

    const isField = element.matches('textarea, input');
    const isList = Boolean(separator);
    const tribute = new Tribute({
        trigger: isList ? undefined : trigger,
        autocompleteMode: isList,
        values: (text, callback) => {
            // Under a list field the menu is at least as wide as the field. Tribute rewrites
            // the whole inline style of the menu when it places it, hence a variable.
            if (isList) {
                document.documentElement.style.setProperty('--imatic-list-menu-min-width', element.offsetWidth + 'px');
            }
            callback(matchUsers(users, text));
        },
        lookup: 'username',
        fillAttr: 'username',
        // the list is already filtered and ordered by matchUsers()
        searchOpts: { skip: true },
        selectClass: 'tribute-highlight',
        containerClass: isList ? 'tribute-container-mentions tribute-container-list' : 'tribute-container-mentions',
        itemClass: 'tribute-item',
        // Tribute inserts this as HTML into a contenteditable and as plain text elsewhere.
        selectTemplate: (item) => {
            if (!item) {
                return '';
            }
            const mention = isList ? item.original.username + separator + ' ' : trigger + item.original.username;
            return isField ? mention : escapeHtml(mention);
        },
        menuItemTemplate: (item) => {
            const user = item.original;
            const name = user.name && user.name !== user.username ? ` <span class="tribute-item-name">${escapeHtml(user.name)}</span>` : '';
            return escapeHtml(user.username) + name;
        },
        noMatchTemplate: () => '',
        menuShowMinLength: 1,
        // an entry of a list may be a real name with spaces
        allowSpaces: isList,
        // Tribute cuts the suffix length out of the text behind the caret when it has no
        // trigger, so in a list the separator comes from selectTemplate instead.
        replaceTextSuffix: isList ? '' : ' ',
        positionMenu: true,
        spaceSelectsMatch: false,
    });
    if (isList) {
        // Tribute completes the last whitespace-separated word. In a list the unit is the
        // entry after the last separator: "anna,bo" completes "bo", "Jan No" as a whole.
        tribute.range.getLastWordInText = (text) => {
            const entries = String(text).replace(/\u00A0/g, ' ').split(/[,|]/);
            return entries[entries.length - 1].replace(/^\s+/, '');
        };
        // the constructor switches spaces off for every completion without a trigger
        tribute.allowSpaces = true;
    }
    tribute.attach(element);

    // A list field is a plain form input: the browser would offer what was submitted in
    // it before, in a menu of its own over this one.
    const autocomplete = element.getAttribute('autocomplete');
    if (isList) {
        element.setAttribute('autocomplete', 'off');
    }

    // Tab and Enter pick the highlighted person before the editor sees the key.
    const onKeyDown = (event) => {
        if (tribute.isActive && (event.key === 'Tab' || event.key === 'Enter')) {
            event.preventDefault();
            event.stopPropagation();
            tribute.selectItemAtIndex(tribute.menuSelected, event);
            tribute.hideMenu();
        }
    };
    const onBlur = () => {
        if (tribute.isActive) {
            tribute.hideMenu();
        }
    };
    element.addEventListener('keydown', onKeyDown, { capture: true });
    element.addEventListener('blur', onBlur);

    const detach = () => {
        element.removeEventListener('keydown', onKeyDown, { capture: true });
        element.removeEventListener('blur', onBlur);
        if (isList) {
            if (autocomplete === null) {
                element.removeAttribute('autocomplete');
            } else {
                element.setAttribute('autocomplete', autocomplete);
            }
        }
        if (tribute.isActive) {
            tribute.hideMenu();
        }
        tribute.detach(element);
        if (tribute.menu && tribute.menu.parentNode) {
            tribute.menu.parentNode.removeChild(tribute.menu);
        }
        delete element.__imaticMentions;
    };
    element.__imaticMentions = detach;
    return detach;
}

export function attachMentions(root, users, options = {}) {
    const trigger = options.trigger || '@';
    const list = (users || []).filter((user) => user && user.username);
    const detachers = surfaces(root).map((element) => attachOne(element, list, trigger, options.separator));
    return () => detachers.forEach((detach) => detach());
}
