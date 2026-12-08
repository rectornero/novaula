## Conversioni tra basi e riconoscimento degli errori tipici (per i suggerimenti).
class_name Numeri

const CIFRE := "0123456789ABCDEF"

static func in_base(n: int, base: int) -> String:
	if n == 0:
		return "0"
	var s := ""
	while n > 0:
		s = CIFRE[n % base] + s
		n = n / base
	return s

static func da_base(s: String, base: int) -> int:
	var v := 0
	for c in s.to_upper():
		var d := CIFRE.find(c)
		if d < 0 or d >= base:
			return -1
		v = v * base + d
	return v

## Il valore che esce se si sommano le cifre senza pesi (errore tipico).
static func somma_cifre(s: String) -> int:
	var t := 0
	for c in s.to_upper():
		t += maxi(CIFRE.find(c), 0)
	return t

## Resti letti dall'alto: la stringa al contrario.
static func al_contrario(s: String) -> String:
	var r := ""
	for c in s:
		r = c + r
	return r

## Binario raggruppato da SINISTRA (errore tipico), in base 16 (gruppo 4) o 8 (gruppo 3).
static func gruppi_da_sinistra(bin: String, gruppo: int) -> String:
	var out := ""
	var i := 0
	while i < bin.length():
		var g := bin.substr(i, gruppo)
		out += CIFRE[da_base(g, 2)]
		i += gruppo
	return out

static func pad(s: String, n: int) -> String:
	while s.length() < n:
		s = "0" + s
	return s

## Separatore delle migliaia all'italiana: 10584000 -> 10 584 000.
static func migliaia(n: int) -> String:
	var s := str(n)
	var out := ""
	var k := 0
	for i in range(s.length() - 1, -1, -1):
		out = s[i] + out
		k += 1
		if k % 3 == 0 and i > 0:
			out = " " + out
	return out

static func pedice(base: int) -> String:
	var sub := {"2": "₂", "8": "₈", "1": "₁", "6": "₆", "0": "₀"}
	var out := ""
	for c in str(base):
		out += sub.get(c, c)
	return out
