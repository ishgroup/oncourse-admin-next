import { ApiError } from './http';

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Repeats a read when the connection itself failed (no answer at all), which happens briefly during a deployment.
 * An answer from the server, whatever it says, is never retried.
 */
export const withRetry = async <T>(work: () => Promise<T>, delays: readonly number[] = [400, 1200, 2500]): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await work();
    } catch (error) {
      const delay = delays[attempt];
      const noAnswer = error instanceof ApiError && error.failure === 'unavailable' && error.status === undefined;
      if (!noAnswer || delay === undefined) throw error;
      await wait(delay);
    }
  }
};
