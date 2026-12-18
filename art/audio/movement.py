"""Build the movement sound bank from mono 24 kHz PCM16 previews in argv[1].
CC0 source recordings, downloaded as HQ MP3 and converted using afconvert:
https://freesound.org/people/kyles/sounds/450929/  pull starter
https://freesound.org/people/kyles/sounds/450947/  snowmobile idle
https://freesound.org/people/kyles/sounds/450930/  snowmobile driving
https://freesound.org/people/xkeril/sounds/611277/  snow
https://freesound.org/people/Nox_Sound/sounds/556002/  gravel
https://freesound.org/people/allrealsound/sounds/161756/  wood
"""
import array
import math
import sys
import wave
from pathlib import Path

rate = 24000
out = array.array('h')


def read(number):
    with wave.open(str(Path(sys.argv[1]) / f'{number}.wav')) as src:
        assert src.getparams()[:3] == (1, 2, rate)
        return array.array('h', src.readframes(src.getnframes()))


def append(data, start, duration, level, loop=False):
    offset = round(start * rate)
    n = round(duration * rate)
    samples = list(data[offset:offset+n])
    assert len(samples) == n
    if loop:
        # Blend the tail into audio immediately preceding the start.
        count = rate // 3
        for i in range(count):
            angle = i / count * math.pi / 2
            samples[i-count] = (samples[i-count] * math.cos(angle)
                                + data[offset-count+i] * math.sin(angle))
    else:
        for i in range(n):
            samples[i] *= min(1, i / 120, (n-i-1) / 1440)
    rms = math.sqrt(sum(x*x for x in samples) / n)
    gain = min(level / rms, .9 / max(map(abs, samples)))
    out.extend(round(x * gain * 32767) for x in samples)


for source, times in [(611277, [.055, .695, 1.425, 3.48]),
                      (556002, [.395, 1.485, 2.49, 3.655]),
                      (161756, [3.56, 4.77, 6.095, 6.64])]:
    sound = read(source)
    for t in times:
        append(sound, t, .5, .095)
append(read(450929), 0, 1, .10)
append(read(450947), .65, 4, .145, True)
append(read(450930), 2, 5, .145, True)
path = Path(__file__).resolve().parents[2] / 'apps/client/src/assets/audio/movement.wav'
with wave.open(str(path), 'wb') as dest:
    dest.setparams((1, 2, rate, 0, 'NONE', 'NONE'))
    dest.writeframes(out.tobytes())

