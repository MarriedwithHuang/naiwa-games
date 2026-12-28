// First click/touch/keypress must synchronously call play() or unlock() on the mixer.
function browserBackend(files, options) {
  let ctx, closed = false;
  const decoded = new Map();
  function report(id, err) {
    if (closed) return;
    if (options.onError) options.onError(id, err);
    else console.warn('声音暂不可用', id, String(err));
  }
  function unlock() {
    if (closed) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state !== 'running') ctx.resume().catch(e => report('resume', e));
    } catch (e) { report('unlock', e); }
  }
  function decode(id) {
    if (!decoded.has(id)) {
      const promise = new Promise((ok, fail) => {
        const b = atob(files[id]);
        const data = new Uint8Array(b.length);
        for (let i = 0; i < b.length; i++) data[i] = b.charCodeAt(i);
        ctx.decodeAudioData(data.buffer, ok, fail);
      });
      decoded.set(id, promise);
    }
    return decoded.get(id);
  }
  async function loadMusic(bytes, signal) {
    if (!ctx || closed || !(bytes instanceof ArrayBuffer) || !bytes.byteLength || bytes.byteLength>24*1024*1024) {
      throw new Error('请选择不超过 24 MB 的音乐。');
    }
    const input=await ctx.decodeAudioData(bytes);
    if (input.duration<1 || input.duration>480 || input.numberOfChannels>2)
      throw new Error('请选择 1 秒到 8 分钟的单声道或立体声音乐。');
    let peak=0;
    for(let i=0;i<input.numberOfChannels;i++){
      const data=input.getChannelData(i);
      for(let j=0;j<data.length;j++)peak=Math.max(peak,Math.abs(data[j]));
    }
    if (peak<.001) throw new Error('没有检测到可播放的音乐。');
    if (closed || signal?.aborted) throw new Error('已取消载入。');
    // Keep pitch, timing and both channels. Only attenuate hot masters.
    if(peak>.66)for(let i=0;i<input.numberOfChannels;i++){
      const data=input.getChannelData(i);
      for(let j=0;j<data.length;j++)data[j]*=.66/peak;
    }
    decoded.set('localMusic',Promise.resolve(input));
    return Math.round(input.duration*1000);
  }
  async function loadVoice(bytes, signal) {
    if (!ctx || closed || !(bytes instanceof ArrayBuffer) || !bytes.byteLength || bytes.byteLength>16*1024*1024) {
      throw new Error('请选择不超过 16 MB 的笑声文件。');
    }
    const input = await ctx.decodeAudioData(bytes);
    const hz = input.sampleRate, n = Math.min(input.length, hz*30), mono = new Float32Array(n);
    for (let j=0;j<input.numberOfChannels;j++) {
      const channel = input.getChannelData(j);
      for (let i=0;i<n;i++) mono[i] += channel[i]/input.numberOfChannels;
    }
    const start = mono.findIndex(x => Math.abs(x)>=260/32768);
    if (start < 0 || n - start < .24*hz) throw new Error('文件中未检测到足够长的音频。');
    const from = Math.max(0,start-Math.round(.025*hz)), to = Math.min(n, from + 15*hz);
    let peak = 0;
    for (let i=from;i<to;i++) peak = Math.max(peak, Math.abs(mono[i]));
    const scale = Math.min(1, 11600/32768/peak);
    const spec = {}, clips = {};
    for (const [id,name,secs,rank,gap] of [['laugh','结算爆笑',4.06,5,3200],['full','完整爆笑',15,5,3200]]) {
      const size = Math.min(to - from, Math.round(secs*hz));
      const frag = ctx.createBuffer(1, size, hz), pcm = frag.getChannelData(0);
      const fade = Math.min(Math.floor(size/3),Math.round(.08*hz));
      for (let i=0;i<size;i++) pcm[i] = mono[from+i]*scale*Math.min(1,(size-i-1)/fade);
      const ms = Math.round(size*1000/hz);
      clips[id] = frag;
      spec[id] = {name,ms,rank,gap,group:'角色',volume:.74,duck:ms+65};
    }
    if (closed || (signal && signal.aborted)) throw new Error('已取消载入。');
    for (const [id,frag] of Object.entries(clips)) decoded.set(id,Promise.resolve(frag));
    return spec;
  }
  function voice(id, loop, gain, onEnd) {
    if (!ctx || closed) return null;
    let source, volume, length = 0, offset = 0, started = 0;
    let killed = false, playing = false, seq = 0;
    function time() {
      return source && length ? (ctx.currentTime - started + offset) % length : offset;
    }
    function pause() {
      offset = time();
      seq++;
      playing = false;
      if (!source) return;
      source.onended = null;
      try { source.stop(); } catch (_) {}
      source.disconnect();
      volume.disconnect();
      source = volume = null;
    }
    function stop() { killed = true; pause(); offset = 0; }
    function play() {
      if (playing || killed || closed) return;
      playing = true;
      const current = ++seq;
      const requested = Date.now();
      decode(id).then(buffer => {
        if (current !== seq || killed || closed) return;
        if (!loop && Date.now() - requested > 320) { stop(); onEnd(); return; }
        length = buffer.duration;
        const node = ctx.createBufferSource();
        volume = ctx.createGain();
        volume.gain.value = gain;
        node.buffer = buffer;
        node.loop = loop;
        node.connect(volume);
        volume.connect(ctx.destination);
        node.onended = () => {
          if (source !== node) return;
          stop();
          onEnd();
        };
        source = node;
        started = ctx.currentTime;
        node.start(0, offset % length);
        if (options.onPlaying) options.onPlaying(id);
      }).catch(e => {
        decoded.delete(id);
        if (current !== seq || killed || closed) return;
        stop();
        onEnd();
        report(id, e);
      });
    }
    return {
      play, stop, pause, time,
      gain(x) {
        gain = x;
        if (volume) volume.gain.setTargetAtTime(x, ctx.currentTime, x < volume.gain.value ? .018 : .055);
      },
      active() { return !!source && ctx.state === 'running'; }
    };
  }
  function bind(hold) {
    const visibility = () => hold('hidden', document.hidden);
    const pagehide = () => hold('page', true);
    const pageshow = () => { hold('page', false); visibility(); };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', pagehide);
    window.addEventListener('pageshow', pageshow);
    visibility();
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pagehide);
      window.removeEventListener('pageshow', pageshow);
    };
  }
  return {
    unlock, voice, bind, loadVoice, loadMusic, clearMusic:()=>decoded.delete('localMusic'),
    state: () => closed ? 'closed' : ctx ? ctx.state : 'idle',
    dispose() {
      closed = true;
      decoded.clear();
      if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
    }
  };
}
