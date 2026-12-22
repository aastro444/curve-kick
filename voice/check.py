"""Writes down what a speech recogniser hears in each take, to catch lines that came out garbled."""
import glob, json, os
from faster_whisper import WhisperModel
m = WhisperModel('medium', device='cpu', compute_type='int8'); out = {}
for f in sorted(glob.glob('voice/takes/*.wav')):
    seg, _ = m.transcribe(f, language='ja', beam_size=5, condition_on_previous_text=False)
    out[os.path.basename(f)[:-4]] = ''.join(s.text for s in seg); print(f, out[os.path.basename(f)[:-4]])
json.dump(out, open('voice/takes/heard.json', 'w'), ensure_ascii=False, indent=0)
