"""Performs the commentator's lines with VOICEVOX. Whole sentences, with the long vowels written out, so the timing and melody are the voice's own."""
import json, os, urllib.parse, urllib.request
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
MEN = {'ryusei': (*style('青山龍星', '熱血', '喜び'), 0.0), 'takehiro': (*style('玄野武宏', '喜び', 'ツンギレ'), -.05)}
LINES = {
 'start-0': (1, 'さあ行くぞ！キックオフだー！'), 'start-1': (1, '熱い戦いの始まりだー！'), 'pen-0': (1, '来たー！ペナルティーキックだ！'), 'last-0': (1, 'もう後がないぞ！ここで決めろー！'),
 'wait-0': (0, 'さあ、どこを狙うんだ！'), 'shot-0': (1, '打ったー！'), 'shot-1': (1, '行けー！'), 'curl-0': (1, '曲げてきたー！'), 'hard-0': (1, '強烈だー！'),
 'goal-0': (2, 'ゴーーーール！決まったーー！'), 'goal-1': (2, '入ったー！ゴール！ゴール！ゴーーール！'), 'goal-2': (2, 'うおーー！決めたー！すごいぞー！'),
 'bend-0': (2, '曲がって、曲がって、入ったーー！'), 'bend-1': (2, 'なんだこのカーブは！ゴーーーール！'), 'bull-0': (2, 'ど真ん中！完璧だーー！'), 'under-0': (2, '壁の下！抜けたーー！'),
 'inoff-0': (2, 'ポストからの、ゴーーーール！'), 'three-0': (2, '三連続ゴール！止まらなーーい！'), 'six-0': (2, '六連続！信じられない！'),
 'Saved-0': (2, '止めたーー！すごいぞー！'), 'Saved-1': (2, 'うわーー！スーパーセーブだー！'), 'Blocked-0': (1, 'ああーー！壁だー！'), 'Blocked-1': (1, '壁が止めたー！'),
 'Post-0': (1, 'ポストだー！おしいー！'), 'Over-0': (1, 'ああーー！バーの上だー！'), 'Wide-0': (1, '外れたー！おしいー！'), 'Too soft-0': (1, '弱い！もっと強くー！'),
 'replay-0': (0, 'もう一度見てくれー！'), 'full-0': (1, '試合終了ー！熱い戦いだったー！'), 'best-0': (2, '試合終了ー！新記録だーー！'),
}
SET = [dict(speed=1.05, tone=1.10, pitch=0.0), dict(speed=1.06, tone=1.18, pitch=.01), dict(speed=1.02, tone=1.25, pitch=.02)]
os.makedirs('voice/takes', exist_ok=True)
for who, (sid, label, low) in MEN.items():
    for name, (heat, text) in LINES.items():
        h = SET[heat]; q = json.loads(post('/audio_query', text=text, speaker=sid))
        q.update(speedScale=h['speed'], pitchScale=h['pitch'] + low, intonationScale=h['tone'], volumeScale=1.0, prePhonemeLength=.1, postPhonemeLength=.15, pauseLengthScale=.55, outputSamplingRate=48000, outputStereo=False)
        open(f'voice/takes/{who}-{name.replace(" ", "_")}.wav', 'wb').write(post('/synthesis', q, speaker=sid)); print(who, label, name, text)
json.dump({k: v[1] for k, v in MEN.items()}, open('voice/takes/men.json', 'w'), ensure_ascii=False)
