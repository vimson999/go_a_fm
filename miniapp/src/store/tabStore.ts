type TabListener = (index: number) => void;

let currentIndex = 0;
const listeners = new Set<TabListener>();

export const tabStore = {
  getIndex(): number {
    return currentIndex;
  },
  setIndex(index: number) {
    currentIndex = index;
    listeners.forEach((fn) => fn(index));
  },
  subscribe(fn: TabListener): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
