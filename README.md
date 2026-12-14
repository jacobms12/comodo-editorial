# CÓMODO · Ponte cómodo

Web editorial para una cafetería colombiana imaginaria. La idea es una frase: **“La pereza es una técnica.”** La página empieza con energía y termina en pausa. Al entrar, el vaso sube y las palabras se separan para hacerle sitio. Al final, la cámara apenas se mueve y alguien espera a que pase el agua.

**Ver la web:** https://jacobms12.github.io/comodo-editorial/

![Portada de CÓMODO: PONTE en tinta, cómodo en serif naranja y el vaso de latte helado entre las dos palabras](img/vista-portada.jpg)

## Recorrido

- **Portada.** PONTE, cómodo y el vaso con el logo. La franja se detiene al pasar el puntero.
- **Manifiesto.** “La pereza es una técnica”, en gran formato y sin movimiento.
- **La carta.** Latte helado, Cappuccino, Croissant y Galleta. Cada uno tiene su cartel, su color y un gesto propio. La línea de nombres lleva directamente a cada producto.
- **El lugar y las manos.** Del interior del café al barista y el hilo de agua.
- **Sin prisa.** “Todo lo bueno toma su tiempo”, en reposo.

## Identidad

| Color | Valor |
|---|---|
| Leche cortada | `#F6EFE1` |
| Tostión | `#E84A1C` |
| Azul termo | `#1F3BD6` |
| Guayaba | `#FF8FA8` |
| Verde martes | `#3F7A3A` |
| Tinta quemada | `#171008` |

Bricolage Grotesque para titulares, Instrument Serif Italic para acentos e Inter Tight para el texto.

## Ejecutar en local

Es HTML, CSS y JavaScript sin dependencias ni compilación.

```bash
python -m http.server 8000
```

Abre `http://localhost:8000/`. Todas las rutas son relativas, así que también funciona bajo `/comodo-editorial/` en GitHub Pages.

## Estructura

```
index.html
css/comodo.css      colores, tipos y tiempos en variables
js/comodo.js        menú, franja, índice de la carta y movimiento ligado al scroll
img/                WebP responsivos y el logo en SVG
```

Respeta `prefers-reduced-motion`: sin paralaje, sin franja automática y sin secciones fijadas.

CÓMODO es un proyecto personal de dirección de arte, web y movimiento. La cafetería no existe.
