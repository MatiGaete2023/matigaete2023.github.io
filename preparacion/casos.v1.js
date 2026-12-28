globalThis.AJ_TRAINING = {
  "schemaVersion": 1,
  "version": "2026-12-28.1",
  "notice": "Material original para practicar. Las guías indican fuentes consultadas; las puntuaciones son autoevaluaciones, no notas oficiales.",
  "cases": [
    {
      "id": "AJ-CASO-CIVIL-001",
      "version": "1",
      "title": "Contrato, pago discutido y fundamentación",
      "area": "Civil y procesal",
      "unitIds": [
        "REG-DCI-08",
        "REG-DPC-05",
        "REG-DPC-06"
      ],
      "origin": "Caso original de entrenamiento",
      "review": {
        "type": "ai-assisted",
        "reviewer": "ChatGPT, revisión jurídica asistida por IA",
        "date": "2026-12-28",
        "scope": "Reglas citadas y coherencia del supuesto; no calificación oficial"
      },
      "facts": "Elena demanda el cumplimiento de una obligación contractual. Para este ejercicio se da por establecido que el contrato fue celebrado válidamente y que no existe un régimen especial aplicable. Raúl reconoce que la obligación nació, pero afirma haberla pagado; Elena niega ese pago. El juez debe resolver conforme a los hechos que se acrediten, sin agregar pretensiones ajenas al litigio.",
      "questions": [
        "¿Qué efecto atribuyes al contrato válidamente celebrado y qué papel cumple la buena fe en su ejecución?",
        "¿Cómo distribuyes la carga de probar la obligación y su extinción por pago en el supuesto?",
        "¿Qué debe explicar la sentencia para que su conclusión esté fundamentada, y qué límites impone lo efectivamente sometido a juicio?"
      ],
      "guide": [
        "Distingue fuerza obligatoria y buena fe: CC 1545-1546; no basta la conveniencia unilateral para liberarse.",
        "Aplica CC 1698: quien afirma la obligación prueba su existencia; quien alega extinción, ese hecho. No deduzcas pago sólo de su alegación.",
        "Relaciona hechos acreditados, reglas y decisión; CPC 160 y 170 exigen congruencia y fundamentos, con las excepciones de actuación de oficio previstas legalmente."
      ],
      "sources": [
        {
          "sourceId": "CL-CC",
          "locator": "arts. 1545, 1546 y 1698"
        },
        {
          "sourceId": "CL-CPC",
          "locator": "arts. 160 y 170"
        }
      ]
    },
    {
      "id": "AJ-CASO-PENAL-001",
      "version": "1",
      "title": "Defensa temprana y ley penal favorable",
      "area": "Penal y procesal",
      "unitIds": [
        "REG-DPP-01",
        "REG-DPP-02",
        "REG-DPE-02"
      ],
      "origin": "Caso original de entrenamiento",
      "review": {
        "type": "ai-assisted",
        "reviewer": "ChatGPT, revisión jurídica asistida por IA",
        "date": "2026-12-28",
        "scope": "Reglas citadas y coherencia del supuesto; no calificación oficial"
      },
      "facts": "En una diligencia policial se atribuye a Javiera, una particular, participación en un simple delito. Aún no existe formalización. Se le dice que podrá contar con abogado únicamente después de esa audiencia. Antes de la sentencia de término se promulga una ley que reduce la pena aplicable al hecho; para el ejercicio no hay una regla transitoria especial que modifique ese supuesto.",
      "questions": [
        "¿Desde qué momento puede hacer valer los derechos y garantías propios de una imputada?",
        "¿Es correcta la afirmación de que su defensa letrada debe esperar la formalización?",
        "¿Qué efecto tiene la ley posterior menos rigurosa y qué datos revisarías antes de determinar la pena concreta?"
      ],
      "guide": [
        "CPP 7 vincula las garantías a la primera actuación dirigida en su contra, no exclusivamente a la formalización.",
        "CPP 8 reconoce defensa letrada desde esa primera actuación. Distingue calidad de imputada y culpabilidad.",
        "CP 18 exige aplicar la ley posterior favorable al juzgamiento. La pena concreta requiere hechos, calificación y circunstancias acreditados; no se obtiene de este dato aislado."
      ],
      "sources": [
        {
          "sourceId": "CL-CPP",
          "locator": "arts. 7 y 8"
        },
        {
          "sourceId": "CL-CP",
          "locator": "art. 18"
        }
      ]
    },
    {
      "id": "AJ-CASO-PUBLICO-001",
      "version": "1",
      "title": "Una resolución que no explica sus motivos",
      "area": "Público",
      "unitIds": [
        "REG-DAD-01",
        "REG-DAD-02",
        "REG-DAD-03"
      ],
      "origin": "Caso original de entrenamiento",
      "review": {
        "type": "ai-assisted",
        "reviewer": "ChatGPT, revisión jurídica asistida por IA",
        "date": "2026-12-28",
        "scope": "Reglas citadas y coherencia del supuesto; no calificación oficial"
      },
      "facts": "En un procedimiento al que se aplica la Ley 19.880, un órgano administrativo rechaza una solicitud mediante una resolución que afecta derechos de la interesada. Su única explicación es 'por instrucciones superiores'. No identifica hechos, normas ni recursos. El expediente disponible para el ejercicio no permite determinar una vía especial de reclamación.",
      "questions": [
        "¿Qué presupuestos de actuación válida del órgano revisarías y por qué la orden superior no los reemplaza?",
        "¿Qué exigencias de motivación y contenido resultan relevantes para esta resolución?",
        "¿Qué información pedirías antes de recomendar una vía de impugnación y su plazo?"
      ],
      "guide": [
        "Distingue investidura, competencia y forma conforme a CPR 7; no afirmes sin antecedentes que todas ellas faltan.",
        "Ley 19.880 arts. 11 y 41: hechos y fundamentos de derecho, decisión fundada e información sobre recursos procedentes. Una fórmula vacía no aporta esa fundamentación.",
        "Necesitas conocer acto, autoridad, fecha de notificación, régimen especial y recursos aplicables. La falta de esos datos impide fijar aquí una vía o plazo concreto."
      ],
      "sources": [
        {
          "sourceId": "CL-CPR",
          "locator": "art. 7"
        },
        {
          "sourceId": "CL-L19880",
          "locator": "arts. 11 y 41"
        }
      ]
    }
  ],
  "interviewPrompts": [
    {
      "id": "ENT-TRAYECTORIA-01",
      "criterion": "trayectoria",
      "text": "Describe una decisión profesional difícil que realmente hayas tomado. Explica tu función, qué información tenías, qué decidiste y qué resultado observaste."
    },
    {
      "id": "ENT-MOTIVACION-01",
      "criterion": "motivacion",
      "text": "¿Por qué te interesa la función jurisdiccional? Relaciona tu respuesta con experiencias reales y con las responsabilidades y límites del cargo."
    },
    {
      "id": "ENT-ARGUMENTACION-01",
      "criterion": "argumentacion",
      "text": "Escoge una decisión profesional discutible de tu experiencia. Expón tu fundamento, la mejor objeción y qué dato podría hacerte cambiar de conclusión."
    },
    {
      "id": "ENT-IDONEIDAD-01",
      "criterion": "idoneidad",
      "text": "Describe una situación real en que debiste cuidar imparcialidad, trato respetuoso o integridad. Explica qué hiciste y qué habrías podido mejorar."
    }
  ]
};
