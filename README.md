[![License: GPL-2.0-or-later](https://img.shields.io/badge/License-GPL--2.0--or--later-blue.svg)](https://spdx.org/licenses/GPL-2.0-or-later.html)

# Imatic formatting

## Purpose

Converts markdown into html.

## Installation

```
composer config --unset platform.php
composer require imatic-it/imatic-formatting
```

## Code highlighting

Following url was used to fetch code highlighting code: https://prismjs.com/download.html#themes=prism&languages=markup+css+clike+javascript+bash+clojure+markup-templating+php+sql

It can be disabled with:
```php
$g_plugin_ImaticFormatting_include_prism = false;
```

## Mermaid diagrams

A fenced code block with the language `mermaid` is rendered as a diagram:

````
```mermaid
flowchart LR
    A[New] --> B[Assigned] --> C[Resolved]
```
````

`files/mermaid.min.js` is `dist/mermaid.min.js` of the npm package `mermaid@11.17.2` (MIT),
copied unchanged. To update it: `npm pack mermaid@<version>` and copy that file. It is loaded
only on pages that contain a diagram. A block with a syntax error stays as code, with the
parser's message above it. E-mail notifications keep the source text.

It can be disabled with:
```php
$g_plugin_ImaticFormatting_include_mermaid = false;
```

## ToastUI Editor (WYSIWYG)

This plugin integrates ToastUI Editor to provide a modern WYSIWYG and Markdown editor for text areas in MantisBT.

You can enable or configure the editor in your plugin config.
Example:

```php
public function config(): array
{
    return [
        'include_prism' => true,
        'toastui_editor' => [
            'enabled' => true,
            'textAreas'=> [
                'description',
                'additional_info',
                'additional_information',
                'bugnote_text'
            ],
            'options' => [
                'initialEditType' => 'markdown', // 'markdown' or 'wysiwyg'
                'previewStyle' => 'tab', // 'tab' or 'vertical'
                'height' => false, // Use false for default height
                'useDefaultHTMLSanitizer' => true,
                'useCommandShortcut' => true,
                'useDefaultHTMLSanitizerOptions' => [
                    'allowAttributes' => ['class', 'style'],
                    'allowTags' => ['a', 'b', 'i', 'strong', 'em', 'p', 'br', 'ul', 'ol', 'li', 'code', 'pre'],
                ],
            ],
        ]
    ];
}
```

### Features
- Markdown and WYSIWYG editing mode
- Live preview (tab or vertical split)
- Custom HTML sanitization with [DOMPurify](https://github.com/cure53/DOMPurify)
- Optional keyboard shortcuts
- Automatic synchronization with MantisBT text areas



## User mentions (autocomplete)

When typing `@` in any supported text area, the plugin shows an autocomplete dropdown of assignable users in the current project so you can quickly insert `@username` mentions. The user list is derived from MantisBT's assignee selector (`select[name="handler_id"]`), so only users that can be set as a handler in the current project context are offered — special pseudo-entries such as `[Myself]` and `[Reporter]` are filtered out.

Supported text areas (both plain and ToastUI/WYSIWYG mode):

- `#summary`
- `#description`
- `#steps_to_reproduce`
- `#additional_info`, `#additional_information`
- `#bugnote_text`

### Using the autocomplete from another plugin

A plugin that creates its own editors (ImaticSubprojects does) attaches the same
completion with its own list of people, so there is one implementation
(`js/autocomplete/attach.js`):

```js
const detach = window.ImaticFormatting.attachMentions(root, users, { trigger: '@' });
```

- `root` — a Toast UI editor container (every `.ProseMirror` inside is covered, markdown
  and WYSIWYG), a contenteditable element, a textarea or an input,
- `users` — `[{ username, name }]`; `username` is inserted after the trigger, `name` is
  shown next to it and searched as well (by the start of any word, ignoring case and
  diacritics),
- the returned function removes the completion again.

The issue pages call the same function with the people of the handler select.

#### A list of people instead of a text

With `separator` the field is taken as a list of user names, not as a text with mentions:
there is no trigger, the entry being typed completes from its first letter and the pick is
followed by the separator, ready for the next name.

```js
window.ImaticFormatting.attachMentions(input, users, { separator: ',' });
```

The plugin does this for the "add monitors" input of the issue page
(`#bug_monitor_list_user_to_add`), whether or not the user has the editor switched on.
The menu is at least as wide as the field, with larger rows, and the field gets
`autocomplete="off"`: the browser otherwise shows its own menu of earlier submitted values
over it.

The autocomplete UI is powered by [Tribute.js](https://github.com/zurb/tribute) (bundled, no runtime CDN).

Mention rendering and notifications are handled by MantisBT core: after the markdown converter runs, the plugin pipes the output through `mention_format_text()`, which turns `@username` into a clickable link and (when `$g_enable_user_mention` is enabled in MantisBT config) sends the standard mention notification to that user. See the [MantisBT User Mention configuration](https://www.mantisbt.org/docs/master/en-US/Admin_Guide/html-desktop/admin.preferences.usermention.html) for the notification settings.


## Preview Test Pages

The plugin provides **test pages** where you can see how your Markdown and HTML formatting will be rendered before using it in actual issues.

1. Navigate to the **Plugin Configuration Page**:
   `Manage -> Manage Plugins -> Imatic Formatting`

2. Click on **"Test Issue Formatting Preview"** or open directly:
   [/plugin.php?page=ImaticFormatting/test-issue-previews.php](./plugin.php?page=ImaticFormatting/test-issue-previews.php)

3. You will find several preview sections:

   - 📧 **HTML Rendered Preview** – see how HTML emails will render
   - 📝 **Plain Text Preview** – view the plain text formatting
   - ⚠️ **Broken Format Preview** – simulate text without plugin formatting
   - 🔗 **Link Rendering & Query Parameters** – test links including query strings and `&` characters
   - 🖋️ **Markdown Preview** – test all Markdown elements including headings, lists, blockquotes, code blocks, tables, images, links, and horizontal rules

This is useful for verifying your formatting rules, link handling, WYSIWYG editor integration, and Markdown rendering be

