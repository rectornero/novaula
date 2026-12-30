# Codice dal vivo: un modulo "turtle" per il browser (la grafica della tartaruga di Python).
# Il vero modulo turtle di Python ha bisogno di Tkinter, che nel browser non c'è: questo ne rifà le funzioni
# più usate a scuola e manda i disegni alla pagina, che li anima su un <canvas>.
# Si importa come `import turtle` (o `from turtle import *`) oppure, in italiano, `import tartaruga`.
import math as _m

_buffer = []
_invia = None          # impostata dal worker: riceve una lista di comandi di disegno
_modo_colore = 1.0
_LIMITE = 400


def _cmd(*c):
    _buffer.append(list(c))
    if len(_buffer) >= _LIMITE:
        _svuota()


def _svuota():
    global _buffer
    if _buffer and _invia is not None:
        import json
        _invia(json.dumps(_buffer))
    _buffer = []


def _colore(c):
    if c is None:
        return None
    if isinstance(c, (tuple, list)) and len(c) == 3:
        if _modo_colore == 1.0:
            if not all(0 <= v <= 1 for v in c):
                raise ValueError("con colormode(1.0) i colori RGB vanno da 0 a 1, oppure usa colormode(255)")
            c = tuple(round(v * 255) for v in c)
        return "rgb(%d,%d,%d)" % tuple(int(v) for v in c)
    return str(c)


def colormode(modo=None):
    global _modo_colore
    if modo is None:
        return _modo_colore
    _modo_colore = 255 if modo == 255 else 1.0


class Vec2D(tuple):
    def __new__(cls, x, y):
        return tuple.__new__(cls, (x, y))

    def __repr__(self):
        return "(%.2f,%.2f)" % self


class Turtle:
    _prossimo = 0

    def __init__(self, shape="classic", visible=True):
        Turtle._prossimo += 1
        self._id = Turtle._prossimo
        self._x = 0.0
        self._y = 0.0
        self._dir = 0.0
        self._giu = True
        self._penna = "black"
        self._riempi = "black"
        self._spessore = 1
        self._visibile = visible
        self._in_riempimento = False
        self._punti = []
        self._linee = []
        self._mostra()

    # --- stato visibile della tartaruga (la freccia) ---
    def _mostra(self):
        _cmd("t", self._id, self._x, self._y, self._dir, self._visibile, self._penna, self._riempi)

    # --- movimento ---
    def _vai(self, x, y):
        if self._giu:
            _cmd("s", self._x, self._y, x, y, self._penna, self._spessore)
            if self._in_riempimento:
                self._linee.append((self._x, self._y, x, y, self._penna, self._spessore))
        self._x, self._y = float(x), float(y)
        if self._in_riempimento:
            self._punti.append((self._x, self._y))
        self._mostra()

    def forward(self, distanza):
        r = _m.radians(self._dir)
        self._vai(self._x + distanza * _m.cos(r), self._y + distanza * _m.sin(r))

    def back(self, distanza):
        self.forward(-distanza)

    def left(self, angolo):
        self._dir = (self._dir + angolo) % 360
        self._mostra()

    def right(self, angolo):
        self.left(-angolo)

    def goto(self, x, y=None):
        if y is None:
            x, y = x
        self._vai(x, y)

    def setx(self, x):
        self._vai(x, self._y)

    def sety(self, y):
        self._vai(self._x, y)

    def setheading(self, angolo):
        self._dir = angolo % 360
        self._mostra()

    def home(self):
        self._vai(0, 0)
        self.setheading(0)

    def circle(self, raggio, extent=None, steps=None):
        if extent is None:
            extent = 360
        frazione = abs(extent) / 360
        if steps is None:
            steps = 1 + int(min(11 + abs(raggio) / 6.0, 59.0) * frazione)
        w = extent / steps
        w2 = 0.5 * w
        lato = 2.0 * raggio * _m.sin(_m.radians(w2))
        if raggio < 0:
            lato, w, w2 = -lato, -w, -w2
        self._dir = (self._dir + w2) % 360
        for _ in range(steps):
            self.forward(lato)
            self._dir = (self._dir + w) % 360
        self._dir = (self._dir - w2) % 360
        self._mostra()

    def dot(self, size=None, *colore):
        if size is None:
            size = max(self._spessore + 4, 2 * self._spessore)
        c = _colore(colore[0] if len(colore) == 1 else colore) if colore else self._penna
        _cmd("d", self._x, self._y, size, c)

    def write(self, arg, move=False, align="left", font=("Arial", 8, "normal")):
        nome, grandezza = (font[0], font[1]) if len(font) > 1 else ("Arial", 8)
        stile = font[2] if len(font) > 2 else "normal"
        _cmd("w", self._x, self._y, str(arg), self._penna, align, nome, grandezza, stile)

    def stamp(self):
        _cmd("k", self._x, self._y, self._dir, self._penna, self._riempi)

    # --- penna e colori ---
    def penup(self):
        self._giu = False

    def pendown(self):
        self._giu = True

    def isdown(self):
        return self._giu

    def pensize(self, w=None):
        if w is None:
            return self._spessore
        self._spessore = w

    def pencolor(self, *c):
        if not c:
            return self._penna
        self._penna = _colore(c[0] if len(c) == 1 else c)
        self._mostra()

    def fillcolor(self, *c):
        if not c:
            return self._riempi
        self._riempi = _colore(c[0] if len(c) == 1 else c)
        self._mostra()

    def color(self, *c):
        if not c:
            return self._penna, self._riempi
        if len(c) == 2:
            self._penna, self._riempi = _colore(c[0]), _colore(c[1])
        else:
            self._penna = self._riempi = _colore(c[0] if len(c) == 1 else c)
        self._mostra()

    def begin_fill(self):
        self._in_riempimento = True
        self._punti = [(self._x, self._y)]
        self._linee = []

    def end_fill(self):
        if self._in_riempimento and len(self._punti) > 2:
            _cmd("f", [c for p in self._punti for c in p], self._riempi)
            for l in self._linee:          # il contorno torna sopra il colore, come in Python
                _cmd("s", *l)
        self._in_riempimento = False
        self._punti = []
        self._linee = []

    def filling(self):
        return self._in_riempimento

    # --- informazioni ---
    def position(self):
        return Vec2D(self._x, self._y)

    def xcor(self):
        return self._x

    def ycor(self):
        return self._y

    def heading(self):
        return self._dir

    def distance(self, x, y=None):
        if y is None:
            x, y = x
        return _m.hypot(x - self._x, y - self._y)

    def towards(self, x, y=None):
        if y is None:
            x, y = x
        return _m.degrees(_m.atan2(y - self._y, x - self._x)) % 360

    # --- aspetto ---
    def hideturtle(self):
        self._visibile = False
        self._mostra()

    def showturtle(self):
        self._visibile = True
        self._mostra()

    def isvisible(self):
        return self._visibile

    def speed(self, s=None):
        if s is None:
            return 6
        s = {"fastest": 0, "fast": 10, "normal": 6, "slow": 3, "slowest": 1}.get(s, s)
        _cmd("v", int(s) if 0 <= int(s) <= 10 else 0)

    def shape(self, nome=None):
        return "classic"

    def shapesize(self, *a, **k):
        pass

    def clear(self):
        _cmd("c")

    def reset(self):
        _cmd("c")
        self.__init__()

    def getscreen(self):
        return _schermo

    # sinonimi di Python
    fd = forward
    bk = backward = back
    lt = left
    rt = right
    setpos = setposition = goto
    seth = setheading
    pu = up = penup
    pd = down = pendown
    width = pensize
    pos = position
    ht = hideturtle
    st = showturtle

    # in italiano
    avanti = forward
    indietro = back
    sinistra = left
    destra = right
    vai = goto
    cerchio = circle
    punto = dot
    scrivi = write
    alza_penna = penup
    abbassa_penna = pendown
    colore = color
    colore_penna = pencolor
    colore_riempimento = fillcolor
    spessore = pensize
    inizia_riempimento = begin_fill
    finisci_riempimento = end_fill
    velocita = speed
    nascondi = hideturtle
    mostra = showturtle


Pen = RawTurtle = Turtle
Tartaruga = Turtle


class _Schermo:
    def bgcolor(self, *c):
        if c:
            _cmd("b", _colore(c[0] if len(c) == 1 else c))

    def title(self, *a):
        pass

    def setup(self, *a, **k):
        pass

    def screensize(self, *a, **k):
        pass

    def tracer(self, n=None, delay=None):
        if n == 0:
            _cmd("v", 0)

    def update(self):
        pass

    def delay(self, *a):
        pass

    def colormode(self, modo=None):
        return colormode(modo)

    def clear(self):
        _cmd("c")

    clearscreen = resetscreen = reset = clear

    def _non_qui(self, *a, **k):
        pass

    onclick = onscreenclick = onkey = onkeypress = onkeyrelease = listen = ontimer = _non_qui

    def mainloop(self):
        _svuota()

    exitonclick = done = bye = mainloop

    def window_width(self):
        return 600

    def window_height(self):
        return 600


_schermo = _Schermo()


def Screen():
    return _schermo


_tartaruga = None


def getturtle():
    global _tartaruga
    if _tartaruga is None:
        _tartaruga = Turtle()
    return _tartaruga


getpen = getturtle


def _azzera():
    # chiamata dal worker prima di ogni esecuzione
    global _tartaruga, _buffer, _modo_colore
    _tartaruga = None
    _buffer = []
    _modo_colore = 1.0
    Turtle._prossimo = 0


def _funzione(nome):
    def f(*a, **k):
        return getattr(getturtle(), nome)(*a, **k)
    f.__name__ = nome
    return f


_nomi = [n for n in dir(Turtle) if not n.startswith("_") and callable(getattr(Turtle, n))]
for _n in _nomi:
    globals()[_n] = _funzione(_n)

for _n in ["bgcolor", "title", "setup", "screensize", "tracer", "update", "delay", "mainloop", "exitonclick", "done", "bye",
           "onclick", "onscreenclick", "onkey", "onkeypress", "onkeyrelease", "listen", "ontimer", "clearscreen",
           "resetscreen", "window_width", "window_height"]:
    globals()[_n] = getattr(_schermo, _n)

sfondo = bgcolor
fine = done

__all__ = _nomi + ["bgcolor", "title", "setup", "screensize", "tracer", "update", "delay", "mainloop", "exitonclick",
                   "done", "bye", "Screen", "Turtle", "Pen", "Tartaruga", "colormode", "getturtle", "getpen",
                   "window_width", "window_height", "sfondo", "fine"]
