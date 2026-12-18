import type { Page } from '@playwright/test';
/** What is kept on the device before a spec starts: its riders and who is riding. */
export class Device {
  constructor(private readonly page: Page) {}
  /**
   * Puts riders on the device, in order, and makes `current` the one riding (nobody when it is
   * omitted). Quest is opened once so that it creates its own database; the spec then opens the
   * page it is about.
   */
  async riders(names: string[], current?: string) {
    await this.page.goto('/riders');
    await this.page.getByRole('heading', { level: 1 }).waitFor();
    await this.page.evaluate(
      async ({ names, current }) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('quest');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(['riders', 'meta'], 'readwrite');
          names.forEach((name, index) => {
            const id = 'rider-' + (index + 1);
            tx.objectStore('riders').put({
              id,
              name,
              lookId: null,
              sceneryId: null,
              createdAt: 1000 + index,
            });
            if (name === current) tx.objectStore('meta').put({ key: 'currentRiderId', value: id });
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      },
      { names, current },
    );
  }
  /** One rider, Quinn, who is riding: what most specs need to get past the riders page. */
  quinn() {
    return this.riders(['Quinn'], 'Quinn');
  }
}
