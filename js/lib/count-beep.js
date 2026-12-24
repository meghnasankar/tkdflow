/* A short beep for each number of a countdown: the same plain tone as the round timer's (js/pages/scoreboard.js). */
export function createBeep({ Sound = globalThis.AudioContext || globalThis.webkitAudioContext } = {}) {
  let audio = null;
  return {
    /** Belongs into the press that starts the countdown: a browser allows a sound only then. */
    allow() {
      if (!Sound) return;
      try { audio ||= new Sound(); audio.resume()?.catch?.(() => {}); } catch { audio = null; }   // no sound device: the numbers can be seen
    },
    beep() {
      if (!audio) return;
      const osc = audio.createOscillator(), out = audio.createGain(), at = audio.currentTime + .01, over = at + .12;
      osc.type = 'square'; osc.frequency.value = 880;
      out.gain.setValueAtTime(0, at); out.gain.linearRampToValueAtTime(.3, at + .01);
      out.gain.setValueAtTime(.3, over - .02); out.gain.linearRampToValueAtTime(0, over);
      osc.connect(out); out.connect(audio.destination);
      osc.start(at); osc.stop(over);
    },
  };
}
