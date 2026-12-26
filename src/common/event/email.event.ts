import { EventEmitter } from 'node:events';

export const emailEvent = new EventEmitter();

// Errors here must not be re-thrown: an async listener that throws becomes an
// unhandled promise rejection, which crashes the whole Nest process.
emailEvent.on('sendEmail', async (fn: () => unknown) => {
  try {
    await fn();
  } catch (error) {
    console.error('Email event failed:', error);
  }
});
