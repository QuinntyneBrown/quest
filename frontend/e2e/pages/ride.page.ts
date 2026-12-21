import type { Page } from '@playwright/test';
/** The ride itself: the clock and what is being ridden. */
export class RidePage {
  constructor(private readonly page: Page) {}
  get fullscreen() {
    return this.page.getByRole('button', { name: 'Fullscreen', exact: true });
  }
  get exitFullscreen() {
    return this.page.getByRole('button', { name: 'Exit fullscreen' });
  }
  get panels() {
    return [this.segment, this.race, this.resistance, this.map, this.intensityPanel, this.pause];
  }
  get heading() {
    return this.page.getByRole('heading', { level: 1 });
  }
  /** The ride clock, such as "5:00". */
  get clock() {
    return this.page.locator('.ride-clock__elapsed');
  }
  /** The time left in the ride, such as "25:00 left". */
  get clockLeft() {
    return this.page.locator('.ride-clock__left');
  }
  /** Such as "Lap 2 of 3". */
  get lap() {
    return this.page.locator('.ride-lap strong');
  }
  private get segment() {
    return this.page.getByRole('region', { name: 'Current segment' });
  }
  /** The kind of the current segment, in words. */
  get kind() {
    return this.segment.locator('.segment-panel__name');
  }
  /** The kind's icon beside the word: a kind is never told by colour alone. */
  get kindIcon() {
    return this.segment.locator('.segment-panel__icon svg');
  }
  /** The time left in the current segment. */
  get segmentLeft() {
    return this.segment.locator('.segment-panel__left');
  }
  /** What comes next: its kind, its target resistance and its length. */
  get next() {
    return this.segment.locator('.segment-panel__next');
  }
  /** Whether the segment panel is counting down its last 3 seconds. */
  get countingDown() {
    return this.page.locator('.segment-panel[data-countdown]');
  }
  private get resistance() {
    return this.page.getByRole('region', { name: 'Resistance' });
  }
  get targetResistance() {
    return this.resistance.locator('.resistance__value');
  }
  /** The resistance the bike reports. */
  get bikeResistance() {
    return this.resistance.locator('.resistance__bike .num');
  }
  /** The link state, in words. */
  get ble() {
    return this.page.locator('.ble');
  }
  /** The strip across the top: the whole ride, with where the rider is. */
  get routeStrip() {
    return this.page.getByRole('img', { name: /^Ride progress/ });
  }
  /** The scenery ridden through, by its ID, as the scene behind the cockpit carries it. */
  get scene() {
    return this.page.locator('.ride__scene');
  }
  /** The picture-in-picture map: a button, whose drawing is hidden from assistive technology. */
  get map() {
    return this.page.getByRole('button', { name: 'Open the map' });
  }
  /** The map once it has its scenery's loop to draw. */
  get mapDrawn() {
    return this.page.locator('qs-mini-map[data-ready="true"]');
  }
  /** The map's drawing, which a screen reader does not reach. */
  get mapDrawing() {
    return this.page.locator('qs-mini-map canvas');
  }
  /** How many times the scenery's loop has been ridden round. */
  async mapLap() {
    return Number(await this.page.locator('qs-mini-map').getAttribute('data-lap'));
  }
  /** How much of the loop has been ridden this lap, as a whole percentage. */
  async mapRidden() {
    return Number(await this.page.locator('qs-mini-map').getAttribute('data-ridden'));
  }
  /** Whether the map's drawing has anything painted on it: the loop, the land or the marker. */
  mapIsPainted() {
    return this.mapDrawing.evaluate((canvas) => {
      const { width, height } = canvas as HTMLCanvasElement;
      const pixels = (canvas as HTMLCanvasElement)
        .getContext('2d')!
        .getImageData(0, 0, width, height).data;
      const colours = new Set<number>();
      for (let index = 0; index < pixels.length; index += 4 * 97)
        colours.add((pixels[index] << 16) | (pixels[index + 1] << 8) | pixels[index + 2]);
      // Land, loop, ridden part and marker are different colours.
      return colours.size >= 3;
    });
  }
  mapPicture() {
    return this.mapDrawing.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  }
  /** The size of the map as a target, in CSS pixels. */
  async mapSize() {
    const box = await this.map.boundingBox();
    return { width: box?.width ?? 0, height: box?.height ?? 0 };
  }
  /** Whether the map lies over a panel of the cockpit, which it must never do. */
  mapCovers(panel: string) {
    return this.page.evaluate((panel) => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const map = box('.mini-map');
      const other = box(panel);
      return !(
        map.right <= other.left ||
        map.left >= other.right ||
        map.bottom <= other.top ||
        map.top >= other.bottom
      );
    }, panel);
  }
  /** How far the rider has moved through the scenery, in whole metres. */
  async distance() {
    return Number(await this.scene.getAttribute('data-distance'));
  }
  /** How many times the rider's cranks have turned, to a hundredth of a turn. */
  async crankTurns() {
    return Number(await this.scene.getAttribute('data-crank-turns'));
  }
  /** The look the 3D scene's rider is drawn with, by its ID; absent until the rider is drawn. */
  get sceneRider() {
    return this.scene.locator('qs-ride-scene[data-rider]');
  }
  /** The 3D scene, once it is drawing: it carries whether its camera sways and its quality. */
  get scene3d() {
    return this.scene.locator('qs-ride-scene[data-ready="true"]');
  }
  /** The 3D scene's canvas, once the scene is drawing. */
  get sceneCanvas() {
    return this.scene.locator('qs-ride-scene[data-ready="true"] canvas');
  }
  /** Which scenery the 3D scene has drawn: a scenery's ID, or `test` for the stand-in. */
  get sceneDrawn() {
    return this.scene.locator('qs-ride-scene[data-ready="true"]');
  }
  /** How many frames the 3D scene has drawn. */
  async framesDrawn() {
    return Number(await this.scene.locator('qs-ride-scene').getAttribute('data-frames'));
  }
  /** The app's header, which the ride screen does not have. */
  get appHeader() {
    return this.page.getByRole('banner');
  }
  get rideComplete() {
    return this.page.getByRole('heading', { name: 'Ride complete' });
  }
  /** Whether the page is wider than the screen, so that it scrolls sideways. */
  scrollsSideways() {
    return this.page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
  }
  /** Stops the page's clock, so that time passes only when `pass` says so. */
  async holdTime() {
    await this.page.clock.pauseAt(await this.page.evaluate(() => Date.now() + 500));
  }
  /** Lets time run again at its own pace, as it does for a rider. */
  freeTime() {
    return this.page.clock.resume();
  }
  get pause() {
    return this.page.getByRole('button', { name: 'Pause ride' });
  }
  /** What the screen says once a ride has been ended before the route's end. */
  get rideEndedEarly() {
    return this.page.getByRole('heading', { name: 'Ride ended early' });
  }
  /** A live stat by its name: "Power", "Cadence" or "Output", as a number with its unit. */
  stat(name: 'Power' | 'Cadence' | 'Output') {
    return this.page
      .locator('.live-stats div')
      .filter({ has: this.page.getByText(name, { exact: true }) })
      .locator('dd');
  }
  async labelsAboveReadings() {
    return this.page
      .locator('.live-stats div')
      .evaluateAll(
        (stats) =>
          stats.length === 3 &&
          stats.every(
            (stat) =>
              stat.querySelector('dt')!.getBoundingClientRect().bottom <=
              stat.querySelector('dd')!.getBoundingClientRect().top,
          ),
      );
  }
  private get intensityPanel() {
    return this.page.getByRole('region', { name: 'Intensity' });
  }
  /** The intensity control: a slider from 1 to 10. */
  get intensity() {
    return this.intensityPanel.getByRole('slider', { name: 'Intensity' });
  }
  get raiseIntensity() {
    return this.intensityPanel.getByRole('button', { name: 'Raise intensity' });
  }
  get lowerIntensity() {
    return this.intensityPanel.getByRole('button', { name: 'Lower intensity' });
  }
  /** One level of the thermometer's tube, to tap. */
  intensityLevel(level: number) {
    return this.intensityPanel.locator(`.thermo__level[data-level="${level}"]`);
  }
  /** The levels of the tube that are filled. */
  get filledLevels() {
    return this.intensityPanel.locator('.thermo__level[data-filled]');
  }
  /** The number in the thermometer's bulb. */
  get intensityBulb() {
    return this.intensityPanel.locator('.thermo__bulb');
  }
  /** What the control says a change will do. */
  get intensityTip() {
    return this.intensityPanel.locator('.thermo__tip');
  }
  /** Drags along the tube from one level to another, as a finger would. */
  async dragIntensity(from: number, to: number) {
    const start = await this.intensityLevel(from).boundingBox();
    const end = await this.intensityLevel(to).boundingBox();
    if (!start || !end) throw new Error('The thermometer is not on the screen');
    const middle = (box: { x: number; y: number; width: number; height: number }) =>
      [box.x + box.width / 2, box.y + box.height / 2] as const;
    await this.page.mouse.move(...middle(start));
    await this.page.mouse.down();
    await this.page.mouse.move(...middle(end), { steps: 6 });
    await this.page.mouse.up();
  }
  /** The note beside the target resistance: what the intensity is doing to it. */
  get resistanceChange() {
    return this.page.locator('.resistance__change');
  }
  /** The large label shown over the scene when a segment starts. */
  /** The race with the rider's personal best. */
  get race() {
    return this.page.getByRole('region', { name: 'Personal best' });
  }
  /** "Ahead of your best", "Behind your best", "Level with your best" or "Work energy". */
  get raceWords() {
    return this.race.locator('.race__words');
  }
  /** The gap to the best, such as "+2.0 kJ"; with no best, the work energy so far. */
  get raceDelta() {
    return this.race.locator('.race__delta');
  }
  /** The icon that says ahead or behind without colour: `trending-up`, `trending-down`... */
  get raceIcon() {
    return this.race.locator('.race__icon svg');
  }
  /** The line under the race: that the gap is held, or how to set a first best. */
  get raceHold() {
    return this.race.locator('.race__hold');
  }
  /** What a screen reader is told when the rider goes ahead or falls behind. */
  get raceAnnouncement() {
    return this.page.locator('.ride__race-announcer');
  }
  /** Every change of the race announcement since `watchRaceAnnouncements()`. */
  raceAnnouncements() {
    return this.page.evaluate(
      () => (window as unknown as { raceAnnouncements: string[] }).raceAnnouncements,
    );
  }
  /** Starts counting what the race announcer says, as a screen reader would hear it. */
  watchRaceAnnouncements() {
    return this.raceAnnouncement.evaluate((announcer) => {
      const heard: string[] = [];
      (window as unknown as { raceAnnouncements: string[] }).raceAnnouncements = heard;
      new MutationObserver(() => {
        const words = (announcer.textContent ?? '').trim();
        if (words && heard[heard.length - 1] !== words) heard.push(words);
      }).observe(announcer, { childList: true, characterData: true, subtree: true });
    });
  }
  get cue() {
    return this.page.locator('.cue__label');
  }
  get cueWord() {
    return this.page.locator('.cue__word');
  }
  get cueTarget() {
    return this.page.locator('.cue__target');
  }
  /** What a screen reader is told when a segment starts. */
  get cueAnnouncement() {
    return this.page.locator('.ride__announcer');
  }
  /** Whether the cue is hidden from assistive technology, which hears the announcement. */
  cueIsDecoration() {
    return this.page
      .locator('.cue')
      .evaluate((cue) => cue.closest('[aria-hidden="true"]') !== null);
  }
  /** The name of the animation that brings the cue in: a pulse, or a fade. */
  cueAnimation() {
    return this.cue.evaluate((label) => getComputedStyle(label).animationName);
  }
  /** Whether the cue lies over the target resistance, which it must never cover. */
  cueCoversResistance() {
    return this.cueCovers('qs-resistance');
  }
  /** Whether the cue lies over a panel of the cockpit. */
  cueCovers(panel: string) {
    return this.page.evaluate((panel) => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const cue = box('.cue__label');
      const other = box(panel);
      return !(
        cue.right <= other.left ||
        cue.left >= other.right ||
        cue.bottom <= other.top ||
        cue.top >= other.bottom
      );
    }, panel);
  }
  /** A notice over the ride, such as that the bike is back. */
  get notice() {
    return this.page.locator('.ride-note');
  }
  /**
   * Lets the ride run, a second at a time, until the screen shows something, for what happens
   * at a time a spec need not know, such as the next attempt to reach the bike.
   */
  async passUntil(shown: () => Promise<boolean>, atMostSeconds = 20) {
    for (let second = 0; second < atMostSeconds; second++) {
      await this.redraw();
      if (await shown()) return;
      await this.pass(1);
    }
    await this.redraw();
  }
  /**
   * Lets the screen redraw, with time held, until it shows something that has to be loaded
   * first, such as a dialog. It takes well under a second of the ride's time.
   */
  async redrawUntil(shown: () => Promise<boolean>) {
    // Up to 5 seconds of real time, for work that does not run on the page's clock, such as a
    // read from the device. Each nudge moves the ride's clock by a millisecond, so the whole
    // wait costs the ride at most a fifth of a second.
    const deadline = Date.now() + 5000;
    while (!(await shown()) && Date.now() < deadline) {
      await this.page.clock.runFor(1);
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    // One full frame, so that what has just arrived is drawn.
    await this.redraw();
  }
  /** Lets the screen redraw while time is held: a held clock holds the redraw too. */
  redraw() {
    return this.page.clock.runFor(20);
  }
  /**
   * Lets the ride run on to this many seconds on its clock, with time held. A second of the
   * ride may already have gone by when time was held, so the first move of a spec is to a time
   * on the ride's own clock, not by a count of seconds.
   */
  async passTo(seconds: number) {
    await this.redraw();
    await this.redraw();
    const [minutes, rest] = (await this.clock.innerText()).split(':').map(Number);
    await this.pass(seconds - (minutes * 60 + rest));
    await this.redraw();
  }
  /** Lets exactly this many seconds of the ride pass. */
  pass(seconds: number) {
    return this.page.clock.runFor(seconds * 1000);
  }
}
