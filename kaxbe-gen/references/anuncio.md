# Anuncios

Meta: que una persona concreta entienda qué ofreces y sepa qué hacer ahora. Un anuncio, una oferta, una acción. Si no hay oferta y lo que quieren es presentar la marca o su logotipo, usa `marca.md`.

## 1. Lo que necesitas saber

Pregúntalo junto con lo de siempre, en el mismo mensaje. Salta lo que ya dijo o lo que se ve en su material.

1. **¿Qué anuncias y qué ofreces?** Producto o servicio, precio o promoción, y hasta cuándo.
2. **¿Para quién es y qué problema le quita?**
3. **¿Qué quieres que haga al terminar?** Escribir por WhatsApp, visitar la tienda, comprar, seguir la cuenta. Pide el dato exacto que saldrá en pantalla.
4. **¿Qué material tienes?** Logotipo, fotos del producto, capturas del sistema, reseñas reales, colores.
5. **¿Cómo quieres que se vea?** Ofrece los estilos de abajo.

Si no hay fotos ni logotipo, dilo antes del guion: el anuncio saldrá con dibujo o letras, no con un producto inventado que parezca el suyo.

| Estilo | Cómo se ve | Va bien con |
|---|---|---|
| **Producto en 3D** | El producto gira con luz de comercial | Bebidas, cajas, cosméticos: formas sencillas de modelar |
| **Letras grandes** (recomendado si no hay fotos) | Frases que entran con fuerza al ritmo de la voz | Ofertas, servicios, avisos |
| **Papel recortado** | Fotos recortadas, cinta, fondos de color plano | Comida, moda, negocios locales |
| **Pantalla del sistema** | Capturas reales, con acercamiento a lo que hace | Programas y aplicaciones |
| **Historia corta con personaje** | Alguien tiene el problema y lo resuelve | Marcas que ya tienen personaje |

Si pide un anuncio "para un cliente", usa la carpeta, los colores y el logotipo de ese cliente, no los de otro trabajo.

## 2. Elige la idea

Escribe tres ganchos de tipo distinto y recomienda uno:

- **Problema**: "¿Todavía anotas las ventas en un cuaderno?"
- **Resultado a la vista**: el producto funcionando desde el primer cuadro.
- **Pregunta**: "¿Cuánto vendiste ayer? ¿Seguro?"
- **Rompe la rutina**: una imagen que no se espera en ese rubro.
- **Oferta directa**: solo para gente que ya conoce la marca.

El producto o su resultado aparece en los primeros 3 segundos. No abras con el logotipo.

## 3. Estructura

| Duración | Reparto |
|---|---|
| 15 s | Gancho 3 s, qué es y qué resuelve 7 s, oferta y acción 5 s |
| 30 s | Gancho 3 s, problema 5 s, producto en uso 12 s, prueba 5 s, oferta y acción 5 s |
| 45 a 60 s | Lo mismo con dos beneficios más. Solo si hay algo que demostrar |

Empieza con 15 a 30 s si no te dicen otra cosa.

- **Un beneficio por escena**, dicho como resultado: "sabes cuánto vendiste antes de cerrar", no "módulo de reportes".
- **La prueba es real o no va**: una captura, una demostración, una reseña que la persona te dio.
- **El cierre dura de 2 a 3 s quieto**: logotipo, acción y contacto. La voz dice la acción con las mismas palabras.
- Escribe para que se entienda sin sonido y deja las letras dentro de la zona segura.

## 4. No inventes

Revisa cada frase del guion antes de enseñarlo:

- Precios, descuentos, fechas y cifras: solo los que dio la persona, iguales a los de su página o tienda.
- Nada de reseñas, clientes, premios ni "más de mil negocios" que no te hayan confirmado. Si falta la prueba, usa una demostración.
- Sin promesas absolutas ("el mejor", "resultados en 24 horas", "cura") ni antes y después exagerados.
- No nombres ni muestres a la competencia, ni uses la cara o la voz de alguien sin su permiso.
- La música incluida es propia. Si pide una canción conocida, avisa que en un anuncio necesita licencia comercial.

Muestra aparte, en una lista corta, los datos que salen en pantalla para que los confirme: precio, vigencia, teléfono y nombre de la marca. Un número mal escrito cuesta dinero, así que **espera su visto bueno antes del video final**.

## 5. Arma el plan

Carpeta: `videos/anuncios/<marca>-<oferta>/`, con `material/` para lo que te pasen.

```json
{
  "titulo": "Kaxbe POS, 20 s",
  "tipo": "anuncio",
  "formato": "vertical",
  "duracion_objetivo": 20,
  "estilo": {"acento": "#3FA66B", "fondo": "#14110F"},
  "voz": {"motor": "gemini", "nombre": "Puck", "estilo": "cercano y con energía, ritmo ágil"},
  "escenas": [
    {"animacion": "escenas.html#1", "narracion": "¿Todavía anotas las ventas en un cuaderno?", "texto": "¿OTRA VEZ EL CUADERNO?", "sfx": "golpe"},
    {"imagen": "material/ventas.png", "encuadre": "contener", "resaltar": [0.6, 0.1, 0.3, 0.15], "narracion": "Aquí ves lo que llevas vendido hoy."},
    {"remotion": "Cierre.tsx#Cierre", "narracion": "Escríbenos y te lo enseñamos.", "texto": "ESCRÍBENOS", "pausa": 1.5}
  ]
}
```

Si va a dos lugares, haz primero el vertical y acomoda después el horizontal. Para probar qué funciona, ofrece dos versiones que cambien **solo el gancho**.

## 6. Entrega

El MP4 y, para publicarlo como anuncio: texto principal de una o dos líneas, título corto y qué botón elegir ("Enviar mensaje", "Comprar"). Recuerda dos cosas: el precio y la promoción deben coincidir con los de su página, y TikTok exige avisar cuando la imagen o la voz realista se hizo con IA. Tú no publicas ni gastas en pauta: eso lo hace la persona.

Reglas de las plataformas, revisadas en diciembre de 2026: ads.tiktok.com/help/article/tiktok-ads-policy-misleading-and-false-content y transparency.meta.com/policies/ad-standards.
