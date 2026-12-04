/**
 * Renders ```mermaid code blocks as diagrams.
 *
 * The server side needs no change: CommonMark turns the fenced block into
 * `<pre><code class="language-mermaid">`. The library (files/mermaid.min.js,
 * about 3.5 MB) is only requested once a page really contains such a block.
 *
 * A block that fails to render keeps its source and gets the parser's message
 * above it. Blocks added to the page later (inline edits, AJAX content) are
 * picked up by a MutationObserver.
 */

const SELECTOR = 'pre > code.language-mermaid';
const DONE_ATTRIBUTE = 'data-imatic-mermaid';

let libraryPromise = null;
let counter = 0;

function isDarkMode() {
    // set by ImaticMantisDarkTheme
    return document.documentElement.classList.contains('dark-mode');
}

function loadLibrary(url) {
    if (!libraryPromise) {
        libraryPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = url;
            script.onload = () => {
                const mermaid = window.mermaid;
                if (!mermaid) {
                    reject(new Error('mermaid.min.js did not define window.mermaid'));
                    return;
                }
                mermaid.initialize({
                    startOnLoad: false,
                    // the diagram text is user content: labels are sanitized (no
                    // scripts or event handlers) and click handlers are disabled
                    securityLevel: 'strict',
                    theme: isDarkMode() ? 'dark' : 'default',
                });
                resolve(mermaid);
            };
            script.onerror = () => reject(new Error(`Cannot load ${url}`));
            document.head.appendChild(script);
        });
    }

    return libraryPromise;
}

function showError(pre, error) {
    const previous = pre.previousElementSibling;
    if (previous && previous.classList.contains('imatic-mermaid-error')) {
        previous.remove();
    }

    const message = document.createElement('div');
    message.className = 'imatic-mermaid-error';
    message.textContent = `Mermaid: ${(error && error.message) || error}`;
    pre.parentNode.insertBefore(message, pre);
}

async function renderBlock(mermaid, code) {
    const pre = code.parentNode;
    const source = code.textContent;
    const id = `imatic-mermaid-${++counter}`;

    try {
        // throws on a syntax error, before render() gets to draw its own error diagram
        await mermaid.parse(source);
        const { svg } = await mermaid.render(id, source);

        const diagram = document.createElement('div');
        diagram.className = 'imatic-mermaid';
        diagram.setAttribute('data-source', source);
        diagram.innerHTML = svg;
        pre.replaceWith(diagram);
    } catch (error) {
        // render() may leave its temporary element behind when it fails
        document.querySelectorAll(`#${id}, #d${id}`).forEach(el => el.remove());
        showError(pre, error);
    }
}

function findBlocks(root) {
    const blocks = [];
    if (root.matches && root.matches(SELECTOR)) {
        blocks.push(root);
    }
    if (root.querySelectorAll) {
        blocks.push(...root.querySelectorAll(SELECTOR));
    }

    return blocks.filter(code => !code.hasAttribute(DONE_ATTRIBUTE)
        // the editor's own preview and editing surface are not ours to rewrite
        && !code.closest('.toastui-editor-defaultUI'));
}

/**
 * @param {string} url address of mermaid.min.js
 */
export function initMermaid(url) {
    // one after another: mermaid.render() is not safe to run concurrently
    let queue = Promise.resolve();

    const process = root => {
        const blocks = findBlocks(root);
        if (!blocks.length) {
            return;
        }

        blocks.forEach(code => code.setAttribute(DONE_ATTRIBUTE, ''));

        queue = queue
            .then(() => loadLibrary(url))
            .then(async mermaid => {
                for (const code of blocks) {
                    if (code.isConnected) {
                        await renderBlock(mermaid, code);
                    }
                }
            })
            .catch(error => {
                blocks.forEach(code => code.isConnected && showError(code.parentNode, error));
            });
    };

    process(document);

    new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(node => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    process(node);
                }
            });
        });
    }).observe(document.body, { childList: true, subtree: true });
}
