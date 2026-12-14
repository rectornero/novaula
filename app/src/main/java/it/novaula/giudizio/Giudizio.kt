package it.novaula.giudizio

fun giudizio(voto: Int): String = when {
    voto !in 1..10 -> "Il voto va da 1 a 10"
    voto >= 9 -> "ottimo"
    voto >= 6 -> "sufficiente"
    else -> "insufficiente"
}
