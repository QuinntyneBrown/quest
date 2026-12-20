import type { Page } from '@playwright/test';
/** A one-pixel picture, answered for every thumbnail. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
/**
 * YouTube, answered on the machine: the titles of the videos a spec names, and a picture for
 * every thumbnail. A video it was not told of is not found, as YouTube says of one that does
 * not exist. Nothing reaches YouTube itself.
 */
export class FakeYouTube {
  private readonly videos = new Map<string, { title: string; author_name: string }>();
  private online = true;
  /** The IDs of the videos whose titles were asked for, in order. */
  readonly asked: string[] = [];
  constructor(private readonly page: Page) {}
  playlist: string[] = [];
  readonly embeds: string[] = [];
  async install() {
    await this.page.route('https://www.youtube-nocookie.com/embed/**', (route) => {
      this.embeds.push(route.request().url());
      return route.fulfill({
        contentType: 'text/html',
        body: `<script>
      onmessage=e=>{
        const m=JSON.parse(e.data);
        const send=(event,info)=>parent.postMessage(JSON.stringify({event,info}),e.origin);
        if(m.event==='listening'){
          send('initialDelivery',{playlist:${JSON.stringify(this.playlist)}});
          send('onReady');
        }
        if(m.event==='command'){
          document.documentElement.dataset.command=m.func;
          if(m.func==='playVideo'||m.func==='pauseVideo')send('onStateChange',m.func==='playVideo'?1:2);
        }
      }
      </script>`,
      });
    });
    await this.page.route('https://www.youtube.com/oembed**', async (route) => {
      if (!this.online) return route.abort('internetdisconnected');
      const about = new URL(route.request().url()).searchParams.get('url') ?? '';
      const id = new URL(about).searchParams.get('v') ?? '';
      this.asked.push(id);
      const video = this.videos.get(id);
      if (!video) return route.fulfill({ status: 404, body: 'Not Found' });
      await route.fulfill({ json: { ...video, type: 'video', provider_name: 'YouTube' } });
    });
    await this.page.route('https://i.ytimg.com/**', (route) =>
      this.online
        ? route.fulfill({ contentType: 'image/png', body: PIXEL })
        : route.abort('internetdisconnected'),
    );
  }
  /** A video YouTube has, with its title and its channel's name. */
  has(id: string, title: string, channel: string) {
    this.videos.set(id, { title, author_name: channel });
  }
  /** Whether YouTube can be reached. */
  reachable(online: boolean) {
    this.online = online;
  }
}
