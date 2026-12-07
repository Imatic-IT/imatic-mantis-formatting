import { getSettings, getMentionUsers } from "./utils/mentionDom";
import { applyShortcutTooltips, installShortcutGuard } from "./utils/shortcuts";
import { initMermaid } from "./mermaid";
import '@toast-ui/editor/dist/toastui-editor.css';
import Editor from '@toast-ui/editor';
import { attachMentions } from "./autocomplete/attach";

// For other plugins that create their own editors (see js/autocomplete/attach.js).
window.ImaticFormatting = Object.assign(window.ImaticFormatting || {}, { attachMentions });

// Plain text fields that get the @mention completion when the editor is switched off.
const PLAIN_MENTION_FIELDS = '#bugnote_text, #description, #steps_to_reproduce, #additional_info, #summary, #additional_information';

// The "add monitors" input of the issue page: user names separated by commas.
const MONITOR_FIELD = '#bug_monitor_list_user_to_add';

function initEditor(textArea, settings, onReady) {

    const editorBarOffset = 70;

    const editorContainer = document.createElement('div');
    editorContainer.id = 'editor';
    textArea.parentNode.insertBefore(editorContainer, textArea.nextSibling);

    const computedStyle = window.getComputedStyle(textArea);
    const baseHeight = parseFloat(computedStyle.height);

    const heightValue = settings.options.height ? settings.options.height : baseHeight + editorBarOffset;

    const savedText = textArea.value || '';

    const editor = new Editor({
        el: editorContainer,
        initialEditType: settings.options.initialEditType || 'markdown',
        initialValue: savedText,
        previewStyle: settings.options.previewStyle || 'tab',
        customHTMLSanitizer: settings.options.useDefaultHTMLSanitizer === false
            ? html => DOMPurify.sanitize(html, settings.options.useDefaultHTMLSanitizerOptions)
            : undefined,
        useCommandShortcut: settings.options.useCommandShortcut || false,
        useDefaultHTMLSanitizerOptions: settings.options.useDefaultHTMLSanitizerOptions || {},
        toolbarItems: settings.options.toolbarItems || [
            ['heading', 'bold', 'italic', 'strike'],
            ['hr', 'quote', 'ul', 'ol', 'task'],
            ['table', 'link', 'image'],
            ['code', 'codeblock'],
            ['scrollSync']
        ],
        autofocus: false,
        // the editor otherwise reports every page load to Google Analytics
        usageStatistics: false,
        hooks: {
            addImageBlobHook: function (blob, callback) {
                return false;
            }
        }
    });
    // The hidden textarea keeps its positive tabindex, so the browser would
    // skip the editor in the tab order. Hand the tabindex over to the editing
    // surfaces (markdown and WYSIWYG) instead.
    const tabIndex = textArea.getAttribute('tabindex');
    if (tabIndex !== null) {
        editorContainer.querySelectorAll('.ProseMirror').forEach(el => {
            el.setAttribute('tabindex', tabIndex);
        });
        textArea.removeAttribute('tabindex');
    }

    editor.on('change', () => {
        textArea.value = editor.getMarkdown();

        textArea.dispatchEvent(new Event('input', { bubbles: true }));
        textArea.dispatchEvent(new Event('change', { bubbles: true }));
    });

    if (settings.options.useCommandShortcut) {
        installShortcutGuard(editor, editorContainer);
    }

    attachMentions(editorContainer, getMentionUsers());

    if (typeof onReady === 'function') {
        onReady(editor, editorContainer, computedStyle);
    }

    return editor;
}

document.addEventListener('DOMContentLoaded', () => {

    const settings = getSettings();

    // independent of the editor: diagrams are part of the rendered text
    if (settings.mermaidUrl) {
        initMermaid(settings.mermaidUrl);
    }

    // independent of the editor as well: a plain input of the core
    document.querySelectorAll(MONITOR_FIELD).forEach(field => attachMentions(field, getMentionUsers(), { separator: ',' }));

    if (!settings.enabled) return;


    if (!settings.enabledForUser) {
        const users = getMentionUsers();
        document.querySelectorAll(PLAIN_MENTION_FIELDS).forEach(field => attachMentions(field, users));
        return;
    }

    if (settings.options.useCommandShortcut) {
        applyShortcutTooltips(Editor);
    }

    settings.textAreas.forEach(id => {

        const textarea = document.getElementById(id);

        if (!textarea) return;

        initEditor(textarea, settings, (editorInstance, editorContainer, computedStyle) => {

            let editorForChangeBgColor = editorContainer;

            if (settings.options.initialEditType === 'wysiwyg') {
                const wwMode = editorContainer.querySelector('.toastui-editor.ww-mode');
                if (wwMode) {
                    editorForChangeBgColor = wwMode;
                    wwMode.style.backgroundColor = computedStyle.backgroundColor;
                }
            } else if (settings.options.initialEditType === 'markdown') {
                const mdMode = editorContainer.querySelector('.toastui-editor.md-mode');
                if (mdMode) {
                    editorForChangeBgColor = mdMode;
                    mdMode.style.backgroundColor = computedStyle.backgroundColor;
                }
            }
            textarea.style.display = 'none';

            const viewStatusElements = [
                document.getElementById('bugnote_add_view_status'),
                document.getElementById('private')
            ].filter(Boolean);

            viewStatusElements.forEach(viewStatus => {
                viewStatus.addEventListener('change', () => {
                    const computedStyle = window.getComputedStyle(textarea);
                    editorForChangeBgColor.style.backgroundColor = computedStyle.backgroundColor;
                });
            });
        });
    });
});



