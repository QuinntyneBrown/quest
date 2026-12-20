import { PlaylistError } from '@quest/api';
const origin = 'https://www.youtube-nocookie.com';
export function embed(
  host: HTMLElement,
  path: string,
  params: Record<string, string>,
  receive: (event: string, info: unknown) => void,
) {
  const frame = document.createElement('iframe');
  frame.title = 'YouTube video';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture';
  frame.width = '100%';
  frame.height = '100%';
  frame.setAttribute('frameborder', '0');
  const send = (message: object) =>
    frame.contentWindow?.postMessage(
      JSON.stringify({ id: 1, channel: 'widget', ...message }),
      origin,
    );
  const listen = () => send({ event: 'listening' });
  let timer: number | undefined;
  function message(e: MessageEvent) {
    if (e.origin !== origin || e.source !== frame.contentWindow || typeof e.data !== 'string')
      return;
    let data;
    try {
      data = JSON.parse(e.data);
    } catch {
      return;
    }
    if (typeof data?.event !== 'string') return;
    if (data.event === 'onReady' || data.event === 'initialDelivery') window.clearInterval(timer);
    receive(data.event, data.info);
  }
  window.addEventListener('message', message);
  frame.onload = () => {
    window.clearInterval(timer);
    timer = window.setInterval(listen, 500);
    listen();
  };
  frame.src =
    origin +
    '/embed/' +
    path +
    '?' +
    new URLSearchParams({ enablejsapi: '1', playsinline: '1', origin: location.origin, ...params });
  host.append(frame);
  return {
    command: (func: string, ...args: unknown[]) => send({ event: 'command', func, args }),
    dispose() {
      window.clearInterval(timer);
      window.removeEventListener('message', message);
      frame.onload = null;
      frame.src = 'about:blank';
      frame.remove();
    },
  };
}

export function readPlaylist(list: string, signal: AbortSignal): Promise<string[]> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const host = document.createElement('div');
    host.hidden = true;
    document.body.append(host);
    const fail = () => finish();
    const timeout = window.setTimeout(fail, 15000);
    signal.addEventListener('abort', fail, { once: true });
    const player = embed(
      host,
      'videoseries',
      { list, listType: 'playlist', autoplay: '0' },
      (event, info) => {
        if (event === 'onError') return fail();
        if (
          info &&
          typeof info === 'object' &&
          'playlist' in info &&
          Array.isArray(info.playlist) &&
          info.playlist.length
        )
          finish(info.playlist);
      },
    );
    function finish(ids?: string[]) {
      signal.removeEventListener('abort', fail);
      window.clearTimeout(timeout);
      player.dispose();
      host.remove();
      if (ids) resolve(ids);
      else reject(new PlaylistError('playlist'));
    }
  });
}
