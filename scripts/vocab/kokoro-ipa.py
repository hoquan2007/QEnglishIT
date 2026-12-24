"""IPA for new headwords from the Kokoro pronunciation dictionaries (misaki, Apache-2.0), which also drive the audio.

Usage: python scripts/vocab/kokoro-ipa.py <words.json> <out.json>    in: ["phone charger", ...]  out: {word: [us, uk]}
"""
import json, re, sys
from pathlib import Path
from misaki import en, espeak

SYMBOLS = {"A": "eɪ", "I": "aɪ", "W": "aʊ", "Y": "ɔɪ", "O": "oʊ", "Q": "əʊ", "ʤ": "dʒ", "ʧ": "tʃ", "ᵊ": "ə", "ᵻ": "ɪ", "ɾ": "t", "T": "t", "ʔ": "t", "ɹ": "r"}
ONSETS = set("p b t d k ɡ f v θ ð s z ʃ ʒ h m n l r j w tʃ dʒ pl pr bl br tr dr kl kr ɡl ɡr fl fr θr ʃr sp st sk sm sn sl sw tw dw kw ɡw spr spl str skr skw pj bj kj fj vj mj hj nj tj dj θw".split())
SPLIT = re.compile(r"tʃ|dʒ|[a-zæðŋɐ-ʯβθχ]")
VOWEL = set("aeiouæɑɒɔəɚɛɜɝɪʊʌɐ")

def ipa(ph):
    ph = "".join(SYMBOLS.get(c, c) for c in ph)
    ph = re.sub(r"[^a-zæðŋɐ-ʯβθχˈˌː ]", " ", ph)
    words = []
    for w in ph.split():
        # misaki marks stress right before the vowel; IPA puts it before the whole syllable.
        for m in reversed(list(re.finditer("[ˈˌ]", w))):
            before = SPLIT.findall(w[:m.start()]); start = len(before)
            while start > 0 and before[start - 1] not in VOWEL and "".join(before[start - 1:]) in ONSETS: start -= 1
            onset = "".join(before[start:])
            if not any(c in VOWEL for c in w[:m.start()]): onset = w[:m.start()]
            cut = m.start() - len(onset)
            w = w[:cut] + m.group() + onset + w[m.end():]
        words.append(w)
    return "/" + " ".join(words) + "/"

words = json.loads(Path(sys.argv[1]).read_text("utf-8"))
# espeak covers the words the dictionaries lack, exactly as it does for the audio.
g = [en.G2P(trf=False, british=b, fallback=espeak.EspeakFallback(british=b), unk="") for b in (False, True)]
out = {}
for w in words:
    pair = []
    for g2p in g:
        ph, tokens = g2p(w)
        known = all(t.phonemes for t in tokens if any(c.isalpha() for c in t.text))
        ph = ph.replace("æ", "a") if g2p is g[1] else ph
        pair.append(ipa(ph) if known and ph.strip() else None)
    out[w] = pair
Path(sys.argv[2]).write_text(json.dumps(out, ensure_ascii=False, indent=0), "utf-8")
print(len(out), "words, missing", sum(1 for p in out.values() if None in p))
