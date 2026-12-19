import { PlaylistError } from '@quest/api';
import { parseYouTubeAddress, videoAddress, videoThumbnail } from './parse-youtube-address';

const ID = 'Hq7Lb2sWv0c';
const refusal = (text: string) => {
  try {
    parseYouTubeAddress(text);
  } catch (error) {
    return (error as PlaylistError).code;
  }
  return 'accepted';
};

describe('parseYouTubeAddress', () => {
  it.each([
    'https://www.youtube.com/watch?v=' + ID,
    'http://youtube.com/watch?v=' + ID,
    'https://m.youtube.com/watch?v=' + ID + '&t=42s',
    'https://music.youtube.com/watch?feature=share&v=' + ID,
    'https://youtu.be/' + ID,
    'https://youtu.be/' + ID + '?si=abc&t=1',
    'https://www.youtube.com/shorts/' + ID,
    'https://www.youtube.com/embed/' + ID + '?rel=0',
    'https://www.youtube.com/live/' + ID,
    'https://www.youtube-nocookie.com/embed/' + ID,
    'youtube.com/watch?v=' + ID,
    'www.youtube.com/watch?v=' + ID,
    '  https://WWW.YouTube.com/watch?v=' + ID + '  ',
  ])('reads the video in %s', (text) => {
    expect(parseYouTubeAddress(text)).toEqual({ kind: 'video', id: ID });
  });

  it('keeps an ID with a hyphen and an underscore', () => {
    expect(parseYouTubeAddress('https://youtu.be/a-b_c-d_e-f')).toEqual({
      kind: 'video',
      id: 'a-b_c-d_e-f',
    });
  });

  it('reads a video that is given with its playlist as the video', () => {
    expect(
      parseYouTubeAddress(`https://www.youtube.com/watch?v=${ID}&list=PLx9cQ2rVb7kE3`),
    ).toEqual({ kind: 'video', id: ID });
  });

  it.each([
    'https://www.youtube.com/playlist?list=PLx9cQ2rVb7kE3',
    'https://www.youtube.com/watch?list=PLx9cQ2rVb7kE3',
    'https://www.youtube.com/embed/videoseries?list=PLx9cQ2rVb7kE3',
  ])('reads the playlist in %s', (text) => {
    expect(parseYouTubeAddress(text)).toEqual({ kind: 'playlist', listId: 'PLx9cQ2rVb7kE3' });
  });

  it.each(['', '   ', '\n'])('refuses nothing (%j) as empty', (text) => {
    expect(refusal(text)).toBe('empty');
  });

  it.each([
    'https://example.com/x',
    'https://vimeo.com/76979871',
    'https://notyoutube.com/watch?v=' + ID,
    'https://youtube.com.example.com/watch?v=' + ID,
    'https://example.com/?u=https://youtu.be/' + ID,
    'javascript:alert(1)',
    'ftp://youtube.com/watch?v=' + ID,
    'a video about bikes',
    ID,
  ])('refuses %s as not YouTube', (text) => {
    expect(refusal(text)).toBe('not-youtube');
  });

  it.each([
    'https://www.youtube.com/watch?v=Hq7Lb2sWv0',
    'https://www.youtube.com/watch?v=Hq7Lb2sWv0cc',
    'https://www.youtube.com/watch?v=Hq7Lb2sWv0!',
    'https://www.youtube.com/watch?v=Hq7Lb2sWv0&list=PLx9cQ2rVb7kE3',
    'https://www.youtube.com/watch',
    'https://youtu.be/',
    'https://youtu.be/short',
    'https://www.youtube.com/',
    'https://www.youtube.com/@channel',
    'https://www.youtube.com/shorts/',
    'https://www.youtube.com/playlist?list=<b>',
  ])('refuses %s for its video ID', (text) => {
    expect(refusal(text)).toBe('bad-id');
  });
});

describe('a video on YouTube', () => {
  it('has an address to show and a picture', () => {
    expect(videoAddress(ID)).toBe('www.youtube.com/watch?v=' + ID);
    expect(videoThumbnail(ID)).toBe(`https://i.ytimg.com/vi/${ID}/mqdefault.jpg`);
  });
});
