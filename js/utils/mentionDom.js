import {sanitizeHandlerName} from "./mentionUtils";

export function getSettings() {
    const el = document.querySelector('#imaticFormatting')
    const data = el.dataset.data;
    if (!data) {
        throw new Error('Missing data attribute on #imaticFormatting element');
    }
    return JSON.parse(data);
}
export function getHandlerForMention() {
    const blocked = ["[Myself]", "[Reporter]", "[Já sám]", "[Reportér]"];
    const selects = document.querySelectorAll('select[name="handler_id"]');

    const completions = Array.from(selects).flatMap(select =>
        Array.from(select.options)
            .map(option => ({
                key: sanitizeHandlerName(option.textContent),
                value: option.textContent
            }))
            .filter(user => !blocked.includes(user.key))
    );
    return completions;
}

/**
 * The people of the handler select in the shape attachMentions() takes. The option text
 * only adds decoration (a role icon) to the cleaned name, so the name is not listed twice.
 */
export function getMentionUsers() {
    const seen = new Set();
    return getHandlerForMention()
        .map(handler => ({ username: handler.key, name: handler.key }))
        .filter(user => {
            if (!user.username || seen.has(user.username)) {
                return false;
            }
            seen.add(user.username);
            return true;
        });
}

