package it.novaula.giudizio

import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val voto = findViewById<EditText>(R.id.voto)
        val bottone = findViewById<Button>(R.id.bottone)
        val risultato = findViewById<TextView>(R.id.risultato)

        bottone.setOnClickListener {
            val numero = voto.text.toString().toIntOrNull()
            risultato.text = if (numero == null) {
                "Scrivi un numero"
            } else {
                giudizio(numero)
            }
        }
    }
}
