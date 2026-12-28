// The game owns event timing. This mixer owns the single music voice and effect lifetimes.
function makeMixer(bank, backend, options) {
  const own = (obj, id) => Object.prototype.hasOwnProperty.call(obj, id);
  const clamp = (x, d) => Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : d;
  const maxVoices = 5, holds = new Set(), voices = [], recent = new Map();
  const clock = () => Date.now();
  const mix = { music: clamp(options.music, .46), fx: clamp(options.fx, .78) };
  let selected = Object.keys(bank.tracks)[0], wanted = false, music = null, disposed = false;
  const originalTrack = selected;
  let downUntil = 0, quietUntil = 0, timer, unbind, musicHold = false;
  function lowered() { return downUntil > clock(); }
  function level() { return mix.music * (quietUntil > clock() ? 0 : lowered() ? .5 : 1); }
  function lift() {
    clearTimeout(timer);
    const t = clock();
    if (lowered()) timer = setTimeout(lift, Math.max(1, (quietUntil > t ? quietUntil : downUntil) - t));
    if (music) music.gain(level());
  }
  function silenceFX() {
    while (voices.length) voices.pop().stop();
    downUntil = quietUntil = 0;
    lift();
  }
  function forget(v) {
    const i = voices.indexOf(v);
    if (i >= 0) voices.splice(i, 1);
  }
  function sync() {
    if (disposed) return;
    if (!wanted || holds.size || musicHold || !mix.music) {
      if (music) music.pause();
      return;
    }
    if (!music) {
      const slot = backend.voice(selected, true, level(), () => {
        if (music === slot) { music = null; slot.stop(); }
      });
      if (!slot) return;
      music = slot;
    }
    music.gain(level());
    music.play();
  }
  function hold(reason, value) {
    if (disposed || holds.has(reason) === !!value) return;
    if (value) { holds.add(reason); silenceFX(); }
    else holds.delete(reason);
    sync();
  }
  function unlock() {
    if (!disposed) { backend.unlock(); sync(); }
  }
  function play(id = selected) {
    if (disposed || !own(bank.tracks, id)) return false;
    backend.unlock();
    if (id !== selected) {
      if (music) music.stop();
      music = null;
      selected = id;
    }
    wanted = true;
    musicHold = false;
    sync();
    return true;
  }
  function stop() {
    wanted = false;
    if (music) music.stop();
    music = null;
    silenceFX();
  }
  function setMix(key, amount) {
    if (disposed || !own(mix, key)) return;
    mix[key] = clamp(amount, mix[key]);
    if (key === 'music') sync();
    else if (!mix.fx) silenceFX();
    else for (const v of voices) v.gain(v.scale * mix.fx);
    if (options.onMix) options.onMix({ ...mix });
  }
  function sfx(id, preview = false) {
    if (disposed || holds.size || !mix.fx || !own(bank.effects, id)) return false;
    const spec = bank.effects[id], now = clock();
    const isReaction = spec.group === '角色';
    const group = isReaction ? 'reaction' : id.startsWith('combo') ? 'combo' : id;
    if (!preview && !options.audition && recent.has(group) && now - recent.get(group) < spec.gap) return false;
    if (spec.group === '角色') {
      for (const older of [...voices]) {
        if (older.role && older.rank > spec.rank && !options.audition) return false;
        if (older.role) { forget(older); older.stop(); }
      }
    }
    if (voices.length >= maxVoices) {
      const oldestLow = voices.reduce((a,b) => a.rank <= b.rank ? a : b);
      if (spec.rank < oldestLow.rank) return false;
      forget(oldestLow);
      oldestLow.stop();
    }
    const v = backend.voice(id, false, spec.volume * mix.fx, () => forget(v));
    if (!v) return false;
    v.rank = spec.rank;
    v.role = spec.group === '角色';
    v.scale = spec.volume;
    voices.push(v);
    if (!preview) recent.set(group, now);
    if (spec.duck && wanted && mix.music) {
      if (isReaction) quietUntil = now + spec.duck;
      downUntil = Math.max(downUntil, now + spec.duck);
      lift();
    }
    v.play();
    return true;
  }
  function reset() {
    silenceFX();
    const lastLaugh = recent.get('reaction');
    recent.clear();
    if (lastLaugh != null) recent.set('reaction', lastLaugh);
  }
  async function loadVoice(bytes, signal) {
    if (disposed || !backend.loadVoice) throw new Error('请在构建时传入本地音频。');
    backend.unlock();
    const info = await backend.loadVoice(bytes,signal);
    if (disposed) return;
    silenceFX();
    recent.delete('reaction');
    Object.assign(bank.effects, info);
  }
  async function loadMusic(bytes, name, signal) {
    if (disposed || !backend.loadMusic) throw new Error('此平台需在构建时指定配乐。');
    backend.unlock();
    const ms = await backend.loadMusic(bytes,signal);
    if (disposed || signal?.aborted) return;
    stop();
    bank.tracks.localMusic = {name, ms, style:'本地导入'};
    selected = 'localMusic';
  }
  function restoreMusic() {
    if (disposed || !backend.clearMusic) return;
    stop();
    backend.clearMusic();
    delete bank.tracks.localMusic;
    selected = originalTrack;
  }
  function status() {
    return { ...mix, track: selected, wanted, paused: !!holds.size, disposed,
      active: !!(music && music.active()), musicPaused: musicHold, time: music ? music.time() : 0,
      voices: voices.length, ducked: lowered(), state: backend.state() };
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    unbind();
    stop();
    backend.dispose();
  }
  unbind = backend.bind(hold);
  return {
    bank, unlock, play, stop, reset, sfx: id=>sfx(id), preview: id=>sfx(id,true),
    setMix, status, dispose, loadVoice, loadMusic, restoreMusic,
    pauseMusic() { musicHold = true; sync(); },
    combo(n) { return sfx('combo' + Math.max(1, Math.min(4, Math.trunc(n) || 1))); },
    pause() { hold('user', true); },
    resume() { if (!disposed) { backend.unlock(); hold('user', false); } },
    visible(yes) { hold('hidden', !yes); },
    interrupt(yes) { hold('call', yes); }
  };
}
