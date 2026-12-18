import { signal } from '@angular/core';
import { BLUETOOTH_SUPPORT, RIDER_STORE } from '@quest/api';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: BLUETOOTH_SUPPORT, useValue: { available: () => true } },
        {
          provide: RIDER_STORE,
          useValue: { current: signal(null), restore: () => Promise.resolve(null) },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });
});
