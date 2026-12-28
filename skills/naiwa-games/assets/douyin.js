// Only local MP3 paths. Keep a single mixer alive across the Feed / detail transition.
function dyBackend(files, options) {
  const host = options.host || dy;
  const pool = [];
  let closed = false;
  function report(id, err) {
    if (closed) return;
    if (options.onError) options.onError(id, err);
    else console.warn('声音暂不可用', id, String(err && err.errMsg || err));
  }
  function unlock() {
    if (closed) return;
    try {
      const ctx = host.getAudioContext && host.getAudioContext();
      if (ctx && ctx.resume && ctx.state !== 'running') {
        Promise.resolve(ctx.resume()).catch(e => report('resume', e));
      }
    } catch (e) { report('unlock', e); }
  }
  function voice(id, loop, gain, onEnd) {
    if (closed) return null;
    let slot;
    try {
      slot = pool.find(s => !s.busy && s.id === id) || pool.find(s => !s.busy);
      if (!slot) {
        slot = { p: host.createInnerAudioContext(), busy: false, id: '' };
        pool.push(slot);
      }
      const p = slot.p;
      let live = true, playing = false, began = false;
      function stop() {
        if (!live) return;
        live = false;
        playing = false;
        slot.busy = false;
        if (p.offEnded) p.offEnded(finish);
        if (p.offError) p.offError(error);
        try { p.stop(); } catch (e) { report(id, e); }
      }
      function finish() {
        if (!live) return;
        stop();
        onEnd();
      }
      function error(e) {
        if (!live) return;
        finish();
        report(id, e);
      }
      slot.busy = true;
      p.autoplay = false;
      p.loop = loop;
      p.volume = gain;
      const same = slot.id === id;
      slot.id = id;
      if (!same) p.src = files[id];
      const v = {
        stop,
        active: () => live && playing && p.paused !== true,
        time: () => live ? p.currentTime || 0 : 0,
        gain(x) { if (live) p.volume = x; },
        pause() {
          if (live && playing) { playing = false; try { p.pause(); } catch (e) { error(e); } }
        },
        play() {
          if (!live || playing) return;
          playing = true;
          try {
            if (!began) {
              began = true;
              if (p.onEnded) p.onEnded(finish);
              if (p.onError) p.onError(error);
              if (same && p.seek) p.seek(0);
            }
            const result = p.play();
            if (result && result.catch) result.catch(error);
          } catch (e) { error(e); }
        }
      };
      return v;
    } catch (e) {
      if (slot) slot.busy = false;
      report(id, e);
      return null;
    }
  }
  function bind(hold) {
    const life = s => hold('hidden', s.visible === false || s.type === 'hide');
    const begin = () => hold('call', true);
    const end = () => hold('call', false);
    const hooks = [['LifecycleChange',life],['AudioInterruptionBegin',begin],['AudioInterruptionEnd',end]];
    for (const [key, f] of hooks) if (host['on' + key]) host['on' + key](f);
    return () => { for (const [key, f] of hooks) if (host['off' + key]) host['off' + key](f); };
  }
  return {
    unlock, bind, voice, state: () => closed ? 'closed' : 'host',
    dispose() {
      closed = true;
      for (const s of pool) { try { s.p.destroy(); } catch (_) {} }
      pool.length = 0;
    }
  };
}
