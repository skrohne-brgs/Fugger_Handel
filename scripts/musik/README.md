# Musik erzeugen

Die Stücke stehen als Noten in `stuecke.py`; `klang.py` spielt sie mit aufgenommenen Instrumenten und mischt sie mit Raumhall.
Das Ergebnis liegt fertig in `src/assets/musik` – neu erzeugen muss man es nur nach Änderungen an den Noten.

Benötigt: Python 3 mit NumPy, `fluidsynth`, `ffmpeg` und die Klangsammlung „MS Basic“ von MuseScore (MIT-Lizenz):

```sh
cd scripts/musik
npm pack @jean-is/sounds@1.0.0
tar xzf jean-is-sounds-1.0.0.tgz && mv package klaenge
python3 stuecke.py                  # alle Stücke
python3 stuecke.py winter trauer    # nur einzelne
```
