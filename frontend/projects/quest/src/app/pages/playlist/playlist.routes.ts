import type { Routes } from '@angular/router';
import { PLAYLIST_EDITOR, PLAYLIST_STORE, VIDEO_METADATA } from '@quest/api';
import { IndexedDbPlaylistStore, PlaylistEditor, YouTubeMetadata } from '@quest/domain/playlist';

/**
 * The playlist page with what it needs, bound here and not with the rider's other pages: its
 * code loads when the rider opens it, and its state goes when they leave.
 */
export const playlistRoutes: Routes = [
  {
    path: '',
    title: 'Playlist · Quest',
    loadComponent: () => import('./playlist').then((m) => m.PlaylistPage),
    providers: [
      { provide: PLAYLIST_STORE, useClass: IndexedDbPlaylistStore },
      { provide: VIDEO_METADATA, useFactory: () => new YouTubeMetadata() },
      { provide: PLAYLIST_EDITOR, useClass: PlaylistEditor },
    ],
  },
];
