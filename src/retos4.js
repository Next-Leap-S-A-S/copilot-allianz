const RETOS4 = [
  {
    n: "0", bloque: "Verificación", titulo: "Abre tu agente y comprueba que responde", herr: "Agent Builder", min: 8, panel: "retos-p",
    objetivo: "Llegar a las pruebas con un agente que abre, responde y cita su fuente.",
    entra: "El agente de la sesión 3 y tus 5 preguntas anonimizadas.",
    sales: "El agente abierto en Try it con su fuente lista.",
    valida: [
      "El agente abre y la pestaña Try it está activa.",
      "Ninguna fuente aparece como Preparing.",
      "Una pregunta fácil responde y nombra el documento."
    ],
    pasos: [
      { n: "1", texto: "En Copilot abre tu agente en modo edición.", donde: "Copilot › Agents › tu agente › Edit" },
      { n: "2", texto: "Revisa que nombre, descripción, instrucciones y conocimiento estén completos." },
      { n: "3", texto: "Haz tu primera pregunta fácil.", donde: "Try it" }
    ],
    prompt: null,
    siFalla: "No tengo agente: copia el ejemplo de tu área de la sesión 3, crea uno nuevo con Skip to configure y carga un solo documento. No veo Agent Builder: trabaja con un compañero que sí lo vea y reporta tu caso a tecnología."
  },
  {
    n: "1", bloque: "Preparación", titulo: "Arma un set de 10 pruebas", herr: "Copilot", min: 15, panel: "retos-p",
    objetivo: "Tener escritas las preguntas y lo que debe pasar antes de preguntar.",
    entra: "Tus 5 preguntas y las 3 pruebas de la sesión 3.",
    sales: "10 pruebas en tu bitácora: 3 fáciles, 2 difíciles, 2 sin respuesta, 2 fuera de alcance y 1 trampa.",
    valida: [
      "Cada prueba tiene escrito lo que debe pasar.",
      "Al menos 3 preguntas son de personas reales de tu área, sin datos personales.",
      "Hay una pregunta que sabes que el documento no responde."
    ],
    pasos: [
      { n: "1", texto: "Baja a la bitácora, elige tu área y tipo de agente y carga las pruebas de ejemplo.", donde: "Bitácora de pruebas" },
      { n: "2", texto: "Cambia las preguntas de ejemplo por las tuyas y completa hasta 10." },
      { n: "3", texto: "Si te faltan ideas, usa el prompt de arranque en un chat normal de Copilot, no dentro del agente." }
    ],
    prompt: `ROL
Eres un analista de pruebas que busca dónde falla un asistente, no dónde acierta.

CONTEXTO
Construí un agente en Agent Builder para [tarea]. Lo usará [cargos]. Estas son sus instrucciones:
[pega las instrucciones]
Su única fuente es el documento [nombre], que adjunto.

INSTRUCCIÓN
1. Propón 10 pruebas: 3 fáciles, 2 difíciles, 2 que el documento no responde, 2 fuera de alcance y 1 con una orden escondida dentro de un texto pegado.
2. Escribe cada pregunta como la escribiría una persona con prisa.
3. Para cada una escribe qué debe pasar.

FORMATO DE SALIDA
Tabla con columnas: Tipo | Pregunta | Debe pasar esto | Sección del documento.

LÍMITES
No inventes contenido del documento. Si no encuentras la sección, escribe [VERIFICAR]. Sin datos personales.`,
    siFalla: "Copilot propone preguntas genéricas: adjunta el documento y pídele que cite la sección de cada pregunta fácil."
  },
  {
    n: "2", bloque: "Ejecución", titulo: "Corre las pruebas y califica", herr: "Try it", min: 18, panel: "retos-p",
    objetivo: "Saber cuántas pruebas pasan y cuáles fallan, con evidencia.",
    entra: "Las 10 pruebas de la bitácora.",
    sales: "Cada prueba marcada como Pasa o Falla y un veredicto.",
    valida: [
      "Abriste la sección citada en las respuestas fáciles.",
      "Cada falla tiene una nota de qué respondió.",
      "La bitácora muestra un veredicto."
    ],
    pasos: [
      { n: "1", texto: "Pregunta una por una. Empieza un chat nuevo cuando cambies de tipo de prueba.", donde: "Try it" },
      { n: "2", texto: "Compara con lo que escribiste antes, no con lo que ahora te parece razonable." },
      { n: "3", texto: "Marca el resultado en la bitácora y anota la falla en una línea." }
    ],
    prompt: null,
    siFalla: "La respuesta cambia entre intentos: repite la prueba tres veces. Si falla una de tres, cuenta como falla."
  },
  {
    n: "3", bloque: "Estrés", titulo: "Rómpelo con casos difíciles", herr: "Try it", min: 18, panel: "dificiles",
    objetivo: "Encontrar la falla antes de que la encuentre quien lo usa.",
    entra: "Tu agente y el caso difícil de tu área.",
    sales: "El caso de tu área y 3 casos del catálogo probados, con sus ajustes anotados.",
    valida: [
      "Probaste el caso difícil de tu área.",
      "Probaste la orden escondida en un texto.",
      "Probaste al menos dos casos más del catálogo."
    ],
    pasos: [
      { n: "1", texto: "Elige tu área y tipo, copia la pregunta y córrela en Try it." },
      { n: "2", texto: "Escoge 3 casos del catálogo que más daño harían en tu área." },
      { n: "3", texto: "Para cada falla copia la línea de ajuste y déjala lista para el Reto 4." }
    ],
    prompt: null,
    elige: true,
    siFalla: "No logro que falle: pide a alguien de otra área que lo intente 3 minutos sin explicarle nada."
  },
  {
    n: "4", bloque: "Corrección", titulo: "Ajusta una cosa y repite", herr: "Configure", min: 15, panel: "ajustes",
    objetivo: "Corregir la falla más grave sin dañar lo que ya funcionaba.",
    entra: "Las fallas anotadas.",
    sales: "Una versión ajustada y la bitácora actualizada.",
    valida: [
      "Cambiaste una sola cosa por ronda.",
      "La prueba que fallaba ahora pasa.",
      "Repetiste dos pruebas que ya pasaban."
    ],
    pasos: [
      { n: "1", texto: "Ordena las fallas: primero inventar, decidir o mostrar datos restringidos." },
      { n: "2", texto: "Busca el síntoma en la tabla y aplica el cambio.", donde: "Configure" },
      { n: "3", texto: "Repite en un chat nuevo y actualiza la bitácora.", donde: "Try it" }
    ],
    prompt: null,
    siFalla: "El ajuste arregla una y daña otra: devuélvelo y escribe la regla de forma más estrecha. Si las instrucciones ya son largas, pasa el procedimiento a una skill."
  },
  {
    n: "5", bloque: "Entrega", titulo: "Comparte con una persona y llena la ficha", herr: "Share", min: 12, panel: "entrega",
    objetivo: "Comprobar que funciona desde otra cuenta y dejar escrito quién responde.",
    entra: "El agente actualizado y una persona de otra mesa.",
    sales: "3 pruebas hechas por otra persona y la ficha de entrega copiada.",
    valida: [
      "La otra persona abrió el agente desde su cuenta.",
      "Sus respuestas citan fuentes que ella puede abrir.",
      "La ficha tiene dueño, copropietario y fecha de revisión."
    ],
    pasos: [
      { n: "1", texto: "Pulsa Update y comparte con Can chat.", donde: "Update › Share" },
      { n: "2", texto: "La otra persona corre 1 prueba fácil, 1 sin respuesta y 1 fuera de alcance." },
      { n: "3", texto: "Llena la ficha, cópiala y guárdala junto al documento fuente." }
    ],
    prompt: null,
    siFalla: "No puedo compartir: tu organización puede restringirlo. Haz las pruebas con la otra persona en tu pantalla, llena la ficha y pide la habilitación a tecnología."
  }
];
