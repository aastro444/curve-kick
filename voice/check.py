"""Writes down what a speech recogniser hears in each take, to catch lines that came out garbled."""
import glob, json, os, wave
import numpy as np
from faster_whisper import WhisperModel
m = WhisperModel('medium', device='cpu', compute_type='int8'); out = {}
def load(f):
    w = wave.open(f); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype('f4') / 32768; n = int(len(x) * 16000 / w.getframerate())
    return np.concatenate([np.zeros(4000, 'f4'), np.interp(np.arange(n) * w.getframerate() / 16000, np.arange(len(x)), x).astype('f4'), np.zeros(4000, 'f4')])
for f in sorted(glob.glob('voice/takes/*.wav')):
    seg, _ = m.transcribe(load(f), language='ja', beam_size=5, condition_on_previous_text=False)
    out[os.path.basename(f)[:-4]] = ''.join(s.text for s in seg); print(f, out[os.path.basename(f)[:-4]])
json.dump(out, open('voice/takes/heard.json', 'w'), ensure_ascii=False, indent=0)
