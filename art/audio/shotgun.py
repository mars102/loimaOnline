"""Build shotgun.wav from two CC0 sounds. Supply mono PCM16 44100 Hz WAVs in order.

FOSSarts, Diablo 12g pistol 6 inch, open and close breech 3
https://freesound.org/people/FOSSarts/sounds/741064/
CeebFrack, shell load.ogg
https://freesound.org/people/CeebFrack/sounds/108793/
Both under https://creativecommons.org/publicdomain/zero/1.0/
Timing uses Freesound HQ MP3 previews converted to WAV with afconvert.
"""
import math
import struct
import sys
import wave
from pathlib import Path

RATE = 44100
SIZE = round(.42 * RATE)


def read(path):
    with wave.open(path, 'rb') as src:
        if src.getparams()[:3] != (1, 2, RATE):
            raise ValueError('Expected mono 16-bit PCM at 44.1 kHz')
        n = src.getnframes()
        return struct.unpack(f'<{n}h', src.readframes(n))


def cut(source, start, end, speed, level):
    # A gentle treble roll-off leaves the action audible without the tinny edge.
    data = [0.] * SIZE
    bass = smooth = 0.
    length = min(SIZE, round((end-start)*RATE/speed))
    for i in range(length):
        cursor = start*RATE + i*speed
        k = int(cursor)
        v = source[k] + (source[k+1]-source[k])*(cursor-k)
        bass += .009 * (v-bass)
        smooth += .59 * (v-bass-smooth)
        fade = min(1., i/180, (length-1-i)/1200)
        data[i] = smooth * fade
    peak = max(map(abs, data))
    if peak < 100:
        raise ValueError('No signal in clip')
    return [level * math.tanh(1.65*x/peak) for x in data]


action, shell = map(read, sys.argv[1:])
# Order matches ShotgunAudio.ts. The two shell seats differ in timing and weight.
clips = [
    cut(action, .277, .649, .91, .61),
    cut(action, 1.764, 2.035, .96, .48),
    cut(shell, .058, .396, .94, .42),
    cut(shell, .154, .402, .88, .46),
    cut(action, 2.141, 2.490, .89, .84),
    cut(action, 3.061, 3.247, 1., .30),
]
path = Path(__file__).resolve().parents[2] / 'apps/client/src/assets/audio/shotgun.wav'
with wave.open(str(path), 'wb') as out:
    out.setparams((1, 2, RATE, 0, 'NONE', 'NONE'))
    for cue in clips:
        out.writeframes(struct.pack(f'<{SIZE}h', *(round(x*32767) for x in cue)))
for count in (1, 2):
    mix = [0.] * (RATE*3)
    for cue, at in enumerate([.143, .566, 1.204, 1.424, 1.806]):
        if count == 1 and cue == 3:
            continue
        for i, sample in enumerate(clips[cue]):
            mix[round(at*RATE)+i] += sample
    print(count, 'shell(s), peak dBFS', round(20*math.log10(max(map(abs, mix))), 1))
    assert max(map(abs, mix)) < 1
