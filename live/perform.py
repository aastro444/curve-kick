"""One performer: describe the voice, let it scream a reference, keep the best scream, then perform every line in that voice and keep the best take of each."""
import difflib, gc, json, os, re, sys, time
import numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel
WHO = sys.argv[1]; PART = sys.argv[2] if len(sys.argv) > 2 else '0/1'; OUT = 'live/takes/'; os.makedirs(OUT, exist_ok=True); torch.set_num_threads(os.cpu_count())
MEN = {
 'kenji': 'A Japanese man in his forties, a famous live football commentator, SCREAMING at the top of his lungs into a headset microphone as a last-minute goal goes in. Explosive, ecstatic, hoarse, raspy, voice cracking with emotion, very loud, fast, breathless, huge pitch swings, long roaring vowels. Not calm, not reading: completely losing control with passion.',
 'goro': 'A Japanese man in his fifties with a deep, powerful, gravelly voice, a veteran football commentator ROARING with passion at a packed stadium. Extremely loud, chesty, hoarse shouting, wild excitement, drawn-out roaring vowels, rising pitch, urgent and breathless, bursting with emotion.',
 'taiga': 'A young energetic Japanese man in his late twenties, a hot-blooded live sports commentator YELLING in pure excitement, like an anime hero. Very loud, very fast, bright piercing shouting voice, voice breaking, euphoric, gasping for breath between shouts, enormous energy and dramatic pitch jumps.',
 'tetsu': 'A Japanese man in his sixties from Osaka, a rowdy, funny, warm-hearted uncle SHOUTING at a football match with a thick Kansai accent. Very loud, rough, throaty, gravelly smoker voice, bursting with laughter and disbelief, wildly excited, big swinging intonation. Not calm, not reading.',
 'raizo': 'A Japanese samurai general in his forties, BELLOWING a battle cry across a battlefield. Huge, deep, resonant, theatrical kabuki-like chest voice, fierce and heroic, extremely loud, long trembling drawn-out vowels, explosive attack on every phrase, overwhelming passion.',
 'hayate': 'A Japanese male live radio sports announcer in his thirties, SCREAMING at breakneck speed as a goal goes in. Extremely fast rapid-fire speech, sharp, clear, high tenor voice cracking with excitement, breathless, repeating words, pitch climbing higher and higher, completely overcome.',
}
SCRIPT = json.load(open('live/lines.json'))
REF = 'ゴーーーーーール！！決まったーーー！！信じられない！なんというシュートだーーー！！'
LINES = {
 'start-0': 'さあ行くぞーー！！キックオフだーーー！！', 'start-1': '熱い戦いの、始まりだーーー！！', 'pen-0': '来たーーー！！ペナルティキックだーー！！', 'last-0': 'もう後がないぞ！！ここで決めろーーー！！', 'wait-0': 'さあ！！どこを狙うんだーー！！',
 'shot-0': '打ったーーー！！', 'shot-1': '行けーーー！！', 'curl-0': '曲げてきたーーー！！', 'hard-0': '強烈だーーー！！',
 'goal-0': 'ゴーーーーーール！！決まったーーーー！！', 'goal-1': '入ったーーー！！ゴール！！ゴール！！ゴーーーーール！！', 'goal-2': 'うおおーーー！！決めたーーー！！すごいぞーーー！！',
 'bend-0': '曲がって！！曲がって！！入ったーーーー！！', 'bend-1': 'なんだこのカーブはーーー！！ゴーーーーール！！', 'bull-0': 'ど真ん中ーー！！完璧だーーーー！！', 'under-0': '壁の下！！抜けたーーーー！！', 'inoff-0': 'ポストからの！！ゴーーーーール！！',
 'three-0': '三連続ゴーール！！止まらなーーーい！！', 'six-0': '六連続！！信じられなーーーい！！', 'Saved-0': '止めたーーーー！！すごいぞーーー！！', 'Saved-1': 'うわあーーー！！スーパーセーブだーーー！！',
 'Blocked-0': 'ああーーー！！壁だーーー！！', 'Blocked-1': '壁が止めたーーー！！', 'Post-0': 'ポストだーーー！！おしいーーー！！', 'Over-0': 'ああーーー！！バーの上だーーー！！', 'Wide-0': '外れたーーー！！おしいーーー！！', 'Too soft-0': '弱いーー！！もっと強くーーー！！',
 'replay-0': 'もう一度、見てくれーーー！！', 'full-0': '試合終了ーーー！！熱い戦いだったーーー！！', 'best-0': '試合終了ーー！！新記録だーーーー！！',
 'pk-0': 'さあ！！運命の、ピーケー戦だーーー！！', 'match-0': 'これを決めれば、勝利だーーー！！', 'must-0': '止めるしかないぞーーー！！', 'sudden-0': 'サドンデス突入だーーー！！',
 'g-usa-0': 'アメリカ！！決めたーーー！！', 'g-jpn-0': 'ニッポン！！決めたーーー！！', 'w-usa-0': 'アメリカの！！勝利だーーーー！！', 'w-jpn-0': 'ニッポンの！！勝利だーーーー！！',
}
LINES = SCRIPT[WHO] if WHO in SCRIPT else {**LINES, **SCRIPT['std']}
FANS = ['うおーーーーー！！', 'わあーーーーー！！', 'やったーーーー！！', 'いけーーーー！！', 'ああーーーー……。', 'うわあーーー！！', 'よっしゃーーー！！', 'いいぞーーー！！']
FOLK = ['A Japanese man in his twenties in a football crowd, screaming with joy at the top of his lungs, hoarse.', 'A Japanese woman in her twenties in a football crowd, screaming excitedly, very loud.', 'A Japanese man in his forties in a football crowd, roaring in a deep hoarse voice, very loud.']
def load(kind): return Qwen3TTSModel.from_pretrained(f'Qwen/Qwen3-TTS-12Hz-1.7B-{kind}', device_map='cpu', dtype=torch.float32)
def trim(x):
    x = np.asarray(x, dtype='f4').squeeze(); a = np.flatnonzero(np.abs(x) > .01 * np.abs(x).max()); return x[max(0, a[0] - 600):a[-1] + 1800] if len(a) else x
def pitch(x, sr):
    r = []; n = int(sr * .045)
    for i in range(0, len(x) - n, n // 2):
        s = x[i:i + n] * np.hanning(n)
        if np.sqrt((s ** 2).mean()) < .02: continue
        f = np.fft.rfft(s, 2 * n); a = np.fft.irfft(np.abs(f) ** 2)[:n]; lo, hi = int(sr / 650), int(sr / 75); k = lo + int(np.argmax(a[lo:hi]))
        if a[k] > .35 * a[0]: r.append(sr / k)
    return r or [0]
def shout(x, sr):                              # a scream sits high, moves a lot, and has far more energy around 1 to 4 kHz than talk does
    X = np.abs(np.fft.rfft(x)) ** 2; q = np.fft.rfftfreq(len(x), 1 / sr); p = pitch(x, sr)
    return dict(pitch=round(float(np.median(p))), top=round(float(np.percentile(p, 92))), bite=round(float(10 * np.log10(X[(q > 1000) & (q < 4000)].sum() / X[(q > 80) & (q < 1000)].sum())), 1), secs=round(len(x) / sr, 2))
if WHO == 'fans':
    m = load('VoiceDesign')
    for i, t in enumerate(FANS):
        for j, d in enumerate(FOLK):
            torch.manual_seed(i * 10 + j); t0 = time.time(); w, sr = m.generate_voice_design(text=t, language='Japanese', instruct=d, max_new_tokens=90); x = trim(w[0]); sf.write(f'{OUT}fans-{i}-{j}.flac', x, sr); print(i, j, shout(x, sr), round(time.time() - t0), 's', flush=True)
    sys.exit()
from faster_whisper import WhisperModel
ear = WhisperModel('small', device='cpu', compute_type='int8')
clean = lambda s: re.sub(r'[ー〜~、。！？!?…・\s]', '', s)
def hear(x, sr, text):
    n = int(len(x) * 16000 / sr); y = np.interp(np.arange(n) * sr / 16000, np.arange(len(x)), x).astype('f4'); seg, _ = ear.transcribe(np.concatenate([np.zeros(4000, 'f4'), y, np.zeros(4000, 'f4')]), language='ja', beam_size=3, condition_on_previous_text=False, initial_prompt='サッカー実況。ゴール、壁、キーパー、ポスト、シュート。')
    h = ''.join(s.text for s in seg)[:80]; return h, difflib.SequenceMatcher(None, clean(text), clean(h)).ratio()
def worth(s, r): return min(r, .75) * 2 + min(s['pitch'], 380) / 380 + min(s['top'], 520) / 520 + np.clip(s['bite'] + 8, 0, 14) / 14
log = json.load(open(f'{OUT}{WHO}.json')) if os.path.exists(f'{OUT}{WHO}.json') else {}; best = None
if 'chosen' in log:                            # the voice exists: only the lines it has not performed yet
    x, sr = sf.read(f"{OUT}{WHO}-ref{log['chosen']}.flac", dtype='float32'); log = {**log}; best = (0, x, sr, log['chosen']); LINES = {k: v for k, v in LINES.items() if k not in log and not os.path.exists(f'{OUT}{WHO}-{k.replace(chr(32), chr(95))}.flac')}; m = None; i, n = map(int, PART.split('/')) if '/' in PART else (0, 1); LINES = dict(list(LINES.items())[i::n]); log = {}
else: m = load('VoiceDesign')
PICK = {'raizo': 4, 'tetsu': 2, 'hayate': 1}      # chosen by hand, so that the men differ: a deep samurai, a gravelly uncle, a high fast announcer
for k in ([] if best else [PICK[WHO]] if WHO in PICK else range(5)):
    torch.manual_seed(100 + k); t0 = time.time(); w, sr = m.generate_voice_design(text=REF, language='Japanese', instruct=MEN[WHO], max_new_tokens=190); x = trim(w[0]); s = shout(x, sr); h, r = hear(x, sr, REF); v = worth(s, r); print('ref', k, s, round(r, 2), round(v, 2), h, round(time.time() - t0), 's', flush=True)
    sf.write(f'{OUT}{WHO}-ref{k}.flac', x, sr); log[f'ref{k}'] = dict(s, heard=h, match=round(r, 2))
    if s['secs'] > 3 and (best is None or v > best[0]): best = (v, x, sr, k)
if PART == 'design':                            # only settle on the voice; the lines are shared out between several machines afterwards
    if m is not None: log['chosen'] = best[3]; json.dump(log, open(f'{OUT}{WHO}.json', 'w'), ensure_ascii=False, indent=0)
    sys.exit()
del m; gc.collect(); m = load('Base'); prompt = m.create_voice_clone_prompt(ref_audio=(best[1], best[2]), ref_text=REF, x_vector_only_mode=False); start = time.time()
for name, text in LINES.items():
    top = None
    for k in range(3 if text.count('ー') > 5 else 2):
        if k and time.time() - start > 95 * 60: break
        torch.manual_seed(k * 7 + 1); w, sr = m.generate_voice_clone(text=text, language='Japanese', voice_clone_prompt=prompt, max_new_tokens=100); x = trim(w[0]); s = shout(x, sr); h, r = hear(x, sr, text); v = worth(s, r) - max(0, s['secs'] - 5.5)
        if top is None or v > top[0]: top = (v, x, sr, dict(s, heard=h, match=round(r, 2)))
    sf.write(f'{OUT}{WHO}-{name.replace(" ", "_")}.flac', top[1], top[2]); log[name] = top[3]; print(name, top[3], round((time.time() - start) / 60, 1), 'min', flush=True)
    json.dump(log, open(f'{OUT}{WHO}.part{PART[0]}.json', 'w'), ensure_ascii=False, indent=0)
