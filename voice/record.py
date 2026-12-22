"""Performs the commentator's lines with VOICEVOX. A phrase is text plus the vowels to hold: {mora index: seconds}, -1 for the last one."""
import json, os, urllib.parse, urllib.request, wave, math
API = 'http://localhost:50021'
def post(path, body=None, **q):
    r = urllib.request.Request(f'{API}{path}?{urllib.parse.urlencode(q)}', data=json.dumps(body).encode() if body is not None else b'', headers={'Content-Type': 'application/json'}, method='POST')
    return urllib.request.urlopen(r, timeout=300).read()
speakers = json.loads(urllib.request.urlopen(API + '/speakers').read())
def style(name, *wanted):
    s = next(x for x in speakers if x['name'] == name)
    for w in wanted:
        for y in s['styles']:
            if y['name'] == w: return y['id'], y['name']
    return s['styles'][0]['id'], s['styles'][0]['name']
MEN = {'ryusei': style('青山龍星', '熱血', '喜び'), 'takehiro': style('玄野武宏', '喜び', 'ツンギレ')}
print(MEN)
GOAL = ('ゴール', {1: 1.35, -1: .30})
LINES = {
 'start-0': (1, [('さあ', {-1: .30}), ('行くぞ', {-1: .35}), ('キックオフだ', {-1: .60})]),
 'start-1': (1, [('熱い戦いの', {}), ('始まりだ', {-1: .75})]),
 'pen-0': (2, [('来た', {-1: .70}), ('ペナルティーキックだ', {-1: .40})]),
 'last-0': (2, [('もう後がないぞ', {-1: .40}), ('ここで決めろ', {-1: .80})]),
 'wait-0': (0, [('さあ', {-1: .30}), ('どこを狙うんだ', {-1: .30})]),
 'shot-0': (2, [('打った', {-1: .65})]),
 'shot-1': (2, [('行け', {-1: .70})]),
 'curl-0': (2, [('曲げてきた', {-1: .60})]),
 'hard-0': (2, [('強烈だ', {-1: .60})]),
 'goal-0': (3, [GOAL, ('決まった', {-1: 1.0})]),
 'goal-1': (3, [('入った', {-1: .95}), ('ゴール', {1: .30}), ('ゴール', {1: .35}), GOAL]),
 'goal-2': (3, [('うお', {0: .15, -1: .80}), ('決めた', {-1: .85}), ('すごいぞ', {-1: .60})]),
 'bend-0': (3, [('曲がって', {}), ('曲がって', {}), ('入った', {-1: 1.1})]),
 'bend-1': (3, [('なんだ', {-1: .45}), ('このカーブは', {}), GOAL]),
 'bull-0': (3, [('ど真ん中', {-1: .55}), ('完璧だ', {-1: .90})]),
 'under-0': (3, [('壁の下', {}), ('抜けた', {-1: 1.0})]),
 'inoff-0': (3, [('ポスト', {}), ('からの', {-1: .25}), GOAL]),
 'three-0': (3, [('三連続', {}), ('止まらない', {3: .95, -1: .25})]),
 'six-0': (3, [('六連続', {}), ('信じられない', {-1: .30}), GOAL]),
 'Saved-0': (3, [('止めた', {-1: .90}), ('すごいぞ', {-1: .55})]),
 'Saved-1': (3, [('うわ', {-1: .75}), ('スーパーセーブだ', {-1: .60})]),
 'Blocked-0': (2, [('ああ', {-1: .60}), ('壁だ', {-1: .60})]),
 'Blocked-1': (2, [('壁が', {}), ('止めた', {-1: .70})]),
 'Post-0': (2, [('ポスト', {-1: .35}), ('惜しい', {-1: .75})]),
 'Over-0': (2, [('ああ', {-1: .60}), ('バーの上だ', {-1: .55})]),
 'Wide-0': (2, [('外れた', {-1: .60}), ('惜しい', {-1: .65})]),
 'Too soft-0': (2, [('弱い', {-1: .35}), ('もっと強く', {-1: .55})]),
 'replay-0': (1, [('もう一度', {}), ('見てくれ', {-1: .60})]),
 'full-0': (2, [('試合終了', {-1: .60}), ('熱い戦いだった', {-1: .65})]),
 'best-0': (3, [('試合終了', {-1: .50}), ('新記録だ', {-1: 1.0})]),
}
HEAT = [dict(speed=1.12, pitch=.02, tone=1.35, lift=.04), dict(speed=1.18, pitch=.04, tone=1.45, lift=.08), dict(speed=1.22, pitch=.06, tone=1.55, lift=.12), dict(speed=1.20, pitch=.08, tone=1.65, lift=.17)]
LOWER = {MEN['takehiro'][0]: .30}          # his excited style sits too high for a commentator
def perform(phrase, hold, heat, sid, k):
    h = HEAT[heat]; q = json.loads(post('/audio_query', text=phrase + '！', speaker=sid)); flat = [m for p in q['accent_phrases'] for m in p['moras']]
    for m in flat:
        if m['pitch'] > 0: m['pitch'] -= LOWER.get(sid, 0)
    top = max(m['pitch'] for m in flat) or 5
    hold = {(i % len(flat)): s for i, s in hold.items()}
    for p in q['accent_phrases']:
        out = []
        for m in p['moras']:
            i = next(j for j, x in enumerate(flat) if x is m)
            if m['pitch'] > 0: m['pitch'] += h['lift'] * .5 + k * .03
            if m['consonant_length']: m['consonant_length'] = max(m['consonant_length'] * (1.5 if i == 0 else 1.25), .085 if i == 0 else .05)      # bite on every consonant, most of all the first
            if i == 0: m['vowel_length'] *= 1.2
            out.append(m)
            if i in hold:                    # hold the vowel as a run of short ones that swell up and then fall, with a little shake
                v = m['vowel'].lower() if m['vowel'] in 'AIUEO' else m['vowel']; m['vowel'] = v; secs = hold[i] * h['speed']; n = max(1, round(secs / .13)); peak = max(top + h['lift'], m['pitch'] if m['pitch'] > 0 else top)
                last = i == len(flat) - 1
                for z in range(n):
                    u = (z + 1) / n; bend = min(1, u / .35) if u < .7 or not last else 1 - (u - .7) / .3 * .9
                    out.append(dict(text='ー', consonant=None, consonant_length=None, vowel=v, vowel_length=secs / n, pitch=peak - .16 + .18 * bend + .018 * math.sin(z * 2.6)))
        p['moras'] = out; p['accent'] = min(p['accent'], len(out)); p['is_interrogative'] = False; p['pause_mora'] = None
    q.update(speedScale=h['speed'], pitchScale=h['pitch'], intonationScale=h['tone'], volumeScale=1.4, prePhonemeLength=.12, postPhonemeLength=.06, outputSamplingRate=24000, outputStereo=False)
    return post('/synthesis', q, speaker=sid, enable_interrogative_upspeak='false')
os.makedirs('voice/takes', exist_ok=True)
import io
for who, (sid, label) in MEN.items():
    for name, (heat, parts) in LINES.items():
        pcm = b''
        for k, (t, hold) in enumerate(parts):
            w = wave.open(io.BytesIO(perform(t, hold, heat, sid, k))); pcm += w.readframes(w.getnframes())
        o = wave.open(f'voice/takes/{who}-{name.replace(" ", "_")}.wav', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(24000); o.writeframes(pcm); o.close()
        print(who, label, name, round(len(pcm) / 48000, 2), 's')
json.dump({k: v[1] for k, v in MEN.items()}, open('voice/takes/men.json', 'w'), ensure_ascii=False)
