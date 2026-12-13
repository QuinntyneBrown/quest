// Locally synthesised tyre hiss, wind and the periodic swish of a pedal stroke.
export function createSound() {
  const ctx = new AudioContext();
  const b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const data = b.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = b;
  source.loop = true;
  function layer(type, hz) {
    const gain = ctx.createGain(),
      filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(ctx.destination);
    return gain.gain;
  }
  const wind = layer('lowpass', 430),
    road = layer('bandpass', 1300);
  source.start();
  return {
    play() {
      ctx.resume();
    },
    update(active, ride) {
      const strength = active ? ride.speed / 9 : 0;
      wind.setTargetAtTime(strength * (0.21 + 0.036 * Math.cos(ride.time)), ctx.currentTime, 0.25);
      road.setTargetAtTime(
        strength * (0.032 + 0.007 * Math.sin(2 * ride.crank)),
        ctx.currentTime,
        0.05,
      );
    },
    close() {
      source.stop();
      ctx.close();
    },
  };
}
