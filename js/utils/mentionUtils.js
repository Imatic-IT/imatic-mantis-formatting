
export function sanitizeHandlerName(name) {
    return name.replace(/^[^\w\[]+\s*/, '');
}

export function getMentionQuery(text, offset) {
    const textBeforeCaret = text.slice(0, offset);
    const indexOfAt = textBeforeCaret.lastIndexOf('@');
    if (indexOfAt >= 0) {
        const mentionQuery = textBeforeCaret.slice(indexOfAt + 1);
        if (mentionQuery.includes(' ') || mentionQuery === '') {
            return null;
        }
        return mentionQuery;
    }
    return null;
}
