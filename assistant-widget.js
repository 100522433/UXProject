(function initializeNaviAssistantWidget(global) {
  'use strict';

  const CONVERSATION_KEY = 'navi-assistant-conversation-v1';
  const DRAFT_KEY = 'navi-assistant-draft-v1';
  const PROMPTS = [
    'How do I get around Wrocław?',
    'Where can I find affordable student food?',
    'What should I know about studying at PWr?'
  ];

  function makeEl(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function readSessionValue(key) {
    try {
      return sessionStorage.getItem(key);
    } catch (error) {
      console.warn('[NaviAssistant] Session storage is unavailable.', error);
      return null;
    }
  }

  function writeSessionValue(key, value) {
    try {
      sessionStorage.setItem(key, value);
      return true;
    } catch (error) {
      showFeedback(`This browser could not preserve your draft: ${error.message}`);
      return false;
    }
  }

  function showFeedback(message) {
    const feedback = document.getElementById('navi-ai-feedback');
    if (feedback) feedback.textContent = message;
  }

  function getConversation() {
    const stored = readSessionValue(CONVERSATION_KEY);
    if (!stored) return [];
    try {
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((message) => (
        message
        && (message.role === 'user' || message.role === 'assistant')
        && typeof message.content === 'string'
      ));
    } catch (error) {
      console.warn('[NaviAssistant] Saved conversation could not be read.', error);
      return [];
    }
  }

  function saveConversation(messages) {
    writeSessionValue(CONVERSATION_KEY, JSON.stringify(messages));
  }

  function appendMessage(history, message) {
    const bubble = makeEl(
      'div',
      `navi-ai-message${message.role === 'user' ? ' is-user' : ''}`,
      message.content
    );
    history.appendChild(bubble);
    history.scrollTop = history.scrollHeight;
  }

  function renderConversation(history, messages) {
    history.replaceChildren();
    if (!messages.length) {
      const empty = makeEl('div', 'navi-ai-empty');
      empty.appendChild(makeEl('span', 'material-symbols-outlined', 'smart_toy'));
      empty.appendChild(makeEl('strong', '', 'What can I help you with?'));
      empty.appendChild(makeEl('p', '', 'Ask about campus life, getting around, or finding student-friendly places.'));
      const suggestions = makeEl('div', 'navi-ai-suggestions');
      PROMPTS.forEach((prompt) => {
        const chip = makeEl('button', 'navi-ai-suggestion', prompt);
        chip.type = 'button';
        chip.dataset.prompt = prompt;
        suggestions.appendChild(chip);
      });
      empty.appendChild(suggestions);
      history.appendChild(empty);
      return;
    }
    messages.forEach((message) => appendMessage(history, message));
  }

  function mountWidget() {
    if (document.getElementById('navi-ai-launcher')) return;

    const launcher = makeEl('button', 'navi-ai-launcher');
    launcher.id = 'navi-ai-launcher';
    launcher.type = 'button';
    launcher.setAttribute('aria-label', 'Open Navi AI Assistant');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-controls', 'navi-ai-panel');
    launcher.appendChild(makeEl('span', 'material-symbols-outlined navi-ai-launcher-icon', 'smart_toy'));
    launcher.appendChild(makeEl('span', 'navi-ai-tooltip', 'Ask Navi'));

    const panel = makeEl('section', 'navi-ai-panel');
    panel.id = 'navi-ai-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Navi AI Assistant');

    const header = makeEl('header', 'navi-ai-header');
    const icon = makeEl('div', 'navi-ai-brand-icon');
    icon.appendChild(makeEl('span', 'material-symbols-outlined', 'smart_toy'));
    header.appendChild(icon);
    const title = makeEl('div', 'navi-ai-title');
    title.appendChild(makeEl('strong', '', 'Navi AI Assistant'));
    const status = makeEl('span', 'navi-ai-status');
    status.appendChild(makeEl('span', 'navi-ai-status-dot'));
    status.appendChild(document.createTextNode('Service unavailable'));
    title.appendChild(status);
    header.appendChild(title);

    const minimize = makeEl('button', 'navi-ai-control');
    minimize.type = 'button';
    minimize.title = 'Minimize chat';
    minimize.setAttribute('aria-label', 'Minimize chat');
    minimize.appendChild(makeEl('span', 'material-symbols-outlined', 'remove'));
    header.appendChild(minimize);

    const close = makeEl('button', 'navi-ai-control');
    close.type = 'button';
    close.title = 'Close chat';
    close.setAttribute('aria-label', 'Close chat');
    close.appendChild(makeEl('span', 'material-symbols-outlined', 'close'));
    header.appendChild(close);
    panel.appendChild(header);

    const body = makeEl('div', 'navi-ai-body');
    const note = makeEl('p', 'navi-ai-service-note', 'Navi AI does not have a response service connected yet. Your draft will stay here and won’t be sent.');
    note.setAttribute('role', 'status');
    body.appendChild(note);
    const history = makeEl('div', 'navi-ai-history');
    history.id = 'navi-ai-history';
    history.setAttribute('role', 'log');
    history.setAttribute('aria-live', 'polite');
    renderConversation(history, getConversation());
    body.appendChild(history);

    const feedback = makeEl('div', 'navi-ai-feedback');
    feedback.id = 'navi-ai-feedback';
    feedback.setAttribute('role', 'status');
    body.appendChild(feedback);

    const form = makeEl('form', 'navi-ai-composer');
    const input = document.createElement('input');
    input.id = 'navi-ai-input';
    input.type = 'text';
    input.autocomplete = 'off';
    input.placeholder = 'Ask a campus question…';
    input.setAttribute('aria-label', 'Ask Navi a question');
    input.value = readSessionValue(DRAFT_KEY) || '';
    form.appendChild(input);
    const send = makeEl('button', 'navi-ai-send');
    send.type = 'submit';
    send.setAttribute('aria-label', 'Send message');
    send.title = 'Send message';
    send.appendChild(makeEl('span', 'material-symbols-outlined', 'send'));
    form.appendChild(send);
    body.appendChild(form);
    panel.appendChild(body);

    document.body.append(launcher, panel);

    function openPanel() {
      panel.hidden = false;
      panel.classList.remove('is-minimized');
      launcher.setAttribute('aria-expanded', 'true');
      input.focus();
    }

    function closePanel() {
      panel.hidden = true;
      launcher.setAttribute('aria-expanded', 'false');
      launcher.focus();
    }

    launcher.addEventListener('click', () => {
      if (panel.hidden) openPanel();
      else closePanel();
    });

    minimize.addEventListener('click', () => {
      const minimized = panel.classList.toggle('is-minimized');
      minimize.title = minimized ? 'Restore chat' : 'Minimize chat';
      minimize.setAttribute('aria-label', minimize.title);
      minimize.querySelector('.material-symbols-outlined').textContent = minimized ? 'expand_less' : 'remove';
    });

    close.addEventListener('click', closePanel);

    document.addEventListener('click', (event) => {
      const prompt = event.target.closest('[data-navi-assistant-open]');
      if (prompt) {
        event.preventDefault();
        openPanel();
        return;
      }

      const suggestion = event.target.closest('[data-prompt]');
      if (suggestion && panel.contains(suggestion)) {
        input.value = suggestion.dataset.prompt;
        writeSessionValue(DRAFT_KEY, input.value);
        input.focus();
      }
    });

    input.addEventListener('input', () => writeSessionValue(DRAFT_KEY, input.value));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!input.value.trim()) return;
      showFeedback('Your message has not been sent because the assistant service is unavailable.');
      input.focus();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !panel.hidden) closePanel();
    });

    if (global.location.hash === '#assistant') openPanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountWidget, { once: true });
  } else {
    mountWidget();
  }
})(window);
