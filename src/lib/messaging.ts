import type { MessageMap, MessageType, TypedMessage } from '../shared/types';

/**
 * Send a typed message to the background service worker.
 * Returns a promise that resolves with the typed response.
 */
export function sendToBackground<T extends MessageType>(
  type: T,
  payload: MessageMap[T]['request'],
): Promise<MessageMap[T]['response']> {
  return new Promise((resolve, reject) => {
    const message: TypedMessage<T> = { type, payload, target: 'background' };
    chrome.runtime.sendMessage(message, response => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response as MessageMap[T]['response']);
      }
    });
  });
}

/**
 * Send a typed message to a specific tab's content script.
 */
export function sendToTab<T extends MessageType>(
  tabId: number,
  type: T,
  payload: MessageMap[T]['request'],
): Promise<MessageMap[T]['response']> {
  return new Promise((resolve, reject) => {
    const message: TypedMessage<T> = { type, payload };
    chrome.tabs.sendMessage(tabId, message, response => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response as MessageMap[T]['response']);
      }
    });
  });
}

/**
 * Register a handler for a specific message type in the background or content script.
 * The handler can return a value or a Promise.
 */
export function onMessage<T extends MessageType>(
  type: T,
  handler: (
    payload: MessageMap[T]['request'],
    sender: chrome.runtime.MessageSender,
  ) => MessageMap[T]['response'] | Promise<MessageMap[T]['response']>,
): void {
  chrome.runtime.onMessage.addListener(
    (
      message: TypedMessage<T>,
      sender: chrome.runtime.MessageSender,
      sendResponse: (response: MessageMap[T]['response']) => void,
    ) => {
      if (message.type !== type) return false;

      const result = handler(message.payload, sender);
      if (result instanceof Promise) {
        result
          .then(sendResponse)
          .catch(err => {
            console.error(`[TabGraveyard] Message handler error for ${type}:`, err);
            sendResponse(undefined as unknown as MessageMap[T]['response']);
          });
        return true; // Keep channel open for async response
      } else {
        sendResponse(result);
        return false;
      }
    },
  );
}
