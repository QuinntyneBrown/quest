import { PlaylistError } from '@quest/api';
import { type YouTubeResponse, YouTubeMetadata } from './youtube-metadata';

const answer = (status: number, body: unknown = null): YouTubeResponse => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
});

describe('YouTubeMetadata', () => {
  it('asks YouTube about the video and gives its title and channel', async () => {
    const asked: string[] = [];
    const metadata = new YouTubeMetadata((url) => {
      asked.push(url);
      return Promise.resolve(answer(200, { title: ' Me at the zoo ', author_name: 'jawed' }));
    });

    expect(await metadata.describe('jNQXAC9IVRw')).toEqual({
      title: 'Me at the zoo',
      channel: 'jawed',
    });
    expect(asked).toEqual([
      'https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DjNQXAC9IVRw',
    ]);
  });

  it('keeps markup in a title as the text it is, and cuts a very long one', async () => {
    const metadata = new YouTubeMetadata(() =>
      Promise.resolve(answer(200, { title: '<b>x</b>' + 'y'.repeat(400), author_name: 7 })),
    );

    const details = await metadata.describe('jNQXAC9IVRw');

    expect(details.title).toHaveLength(200);
    expect(details.title?.startsWith('<b>x</b>')).toBe(true);
    expect(details.channel).toBeNull();
  });

  it.each([
    [404, 'not-found'],
    [400, 'not-found'],
    [401, 'private'],
    [403, 'private'],
  ])('refuses a video YouTube answers %i for as %s', async (status, code) => {
    const metadata = new YouTubeMetadata(() => Promise.resolve(answer(status)));

    await expect(metadata.describe('AAAAAAAAAAA')).rejects.toMatchObject({ code });
    await expect(metadata.describe('AAAAAAAAAAA')).rejects.toBeInstanceOf(PlaylistError);
  });

  it('fails, without refusing the video, when YouTube cannot be reached or is in trouble', async () => {
    const down = new YouTubeMetadata(() => Promise.reject(new TypeError('Failed to fetch')));
    const trouble = new YouTubeMetadata(() => Promise.resolve(answer(503)));

    await expect(down.describe('jNQXAC9IVRw')).rejects.not.toBeInstanceOf(PlaylistError);
    await expect(trouble.describe('jNQXAC9IVRw')).rejects.not.toBeInstanceOf(PlaylistError);
  });
});
