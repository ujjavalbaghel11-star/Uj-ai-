(() => {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return;

  const synth = window.speechSynthesis;
  const originalSpeak = synth.speak.bind(synth);
  const femaleNames = /female|woman|samantha|ava|susan|zira|lekha|kalpana|aditi|priya|neerja|veena|karen/i;
  const maleNames = /male|man|david|daniel|george|james|mark|guy|rishi|aarav/i;

  function chooseVoice(lang, mode) {
    const voices = synth.getVoices();
    const base = (lang || 'en-IN').split('-')[0].toLowerCase();
    const matching = voices.filter(voice => voice.lang.toLowerCase().startsWith(base));
    const preferred = mode === 'jarvis' ? maleNames : femaleNames;
    return matching.find(voice => preferred.test(voice.name))
      || matching.find(voice => voice.default)
      || matching[0]
      || voices.find(voice => voice.lang.toLowerCase().startsWith('en-in'))
      || null;
  }

  synth.speak = function (utterance) {
    if (utterance instanceof SpeechSynthesisUtterance) {
      const mode = document.querySelector('[data-mode].active')?.dataset.mode || 'personal';
      const jarvis = mode === 'jarvis';
      const lang = utterance.lang || (/[\\u0900-\\u097F]/.test(utterance.text) ? 'hi-IN' : 'en-IN');
      const voice = chooseVoice(lang, jarvis ? 'jarvis' : 'uj');
      if (voice) utterance.voice = voice;
      utterance.rate = jarvis ? 0.92 : 0.96;
      utterance.pitch = jarvis ? 0.72 : 1.12;
      utterance.volume = 1;
    }
    originalSpeak(utterance);
  };
})();
