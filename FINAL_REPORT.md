# Informe final

29 de diciembre de 2026. Las cifras salen de ejecuciones reales en un Mac local, salvo donde se indica. El detalle está en [reports/](reports/).

## Precisión

1. **¿Qué tan preciso era al inicio?** En 60 productos reales, 36 de 240 valores que faltaban en la etiqueta se mostraban como cero (18,3 % de los productos). Los nutrientes de las fotos salían de la memoria del modelo y no se podían verificar.
2. **¿Y ahora?** Cero valores inventados en esos productos. Los alimentos se buscan en la tabla USDA, con un 91,0 % de los ingredientes encontrados.
3. **¿Qué reconoce mejor?** No se midió con fotos. En la búsqueda de nutrientes, los alimentos simples: 7,5 kcal de error medio.
4. **¿Y peor?** Tampoco se midió con fotos. En la búsqueda, los platos compuestos: 87,4 kcal de error medio.
5. **Error de calorías:** 39,9 kcal de media; mediana 2,4 %.
6. **Proteínas:** 2,41 g; mediana 5,3 %.
7. **Carbohidratos:** 7,77 g; mediana 4,9 %.
8. **Grasas:** 1,67 g; mediana 7,0 %.

   Los puntos 5 a 8 miden solo la búsqueda de nutrientes, con el nombre y los gramos verdaderos ya dados, en los 47 de 75 platos con todos sus ingredientes encontrados. **No son el error de una foto**, que será mayor.
9. **Límites visuales:** una foto no muestra aceite, salsas ni profundidad. La app enseña un rango y pide revisar.
10. **Modelos evaluados:** ninguno. Falta una clave de API.
11. **Coste por análisis:** no medido. Estimado entre 0,002 y 0,024 USD según el modelo, suponiendo 3.000 tokens de entrada y 600 de salida ([detalle](reports/COST_ANALYSIS.md)).

## Producto

12. **Problemas corregidos:** ver [BUG_REPORT](reports/BUG_REPORT.md).
13. **Funciones:** campamento, criaturas, juego completo, foto con rango y fuente, etiquetas incompletas, diario con duplicar, guardar y convertir en receta, informe diario, exportación CSV y JSON, y ajustes para apagar el juego, las calorías o los objetivos.
14. **Criaturas:** 22 formas en 10 familias, cada una con variante aurora.
15. **Animaciones:** 11 poses, más clima, luces, evolución y reacciones.
16. **Hábitats:** 4.
17. **Sistemas de juego:** niveles, amistad, evolución, enciclopedia, recolección, cocina, tienda, decoración, accesorios, misiones, logros, viajes, visitas, equipo, temporadas, sonido opcional, energía semanal con regalos, antojo de la semana, bocados y álbum de momentos.
18. **Minijuegos:** 3. Atrapa frutas y Parejas se jugaron hasta el final; Cocina de campamento solo se abrió y empezó.

## Calidad

19. **Pruebas:** backend en SQLite y PostgreSQL, unitarias de frontend, extremo a extremo en Chrome, accesibilidad, 8 anchos, carga y velocidad.
20. **Pasaron:** 200 de backend (en cada base de datos), 26 unitarias y 32 de extremo a extremo.
21. **Fallaron:** 0 en la última ejecución. Se omiten 2 que necesitan una clave de Gemini.
22. **Vulnerabilidades encontradas:** ninguna explotable en esta revisión interna; 0 conocidas en dependencias. No equivale a una auditoría externa.
23. **Corregidas:** ninguna que corregir. Se endureció la política de contenido.
24. **Rendimiento:** LCP de 440 a 712 ms, salto visual máximo de 0,018, 60 fps en el campamento con CPU 4 veces más lenta. API con 100 usuarios simulados: 0 errores, p95 de 11,7 ms sin contar fotos. Todo en local; producción será más lenta.
25. **Dependencias nuevas** y 26. **sus licencias:** ver [DEPENDENCY_AUDIT](reports/DEPENDENCY_AUDIT.md). Solo dos fuentes llegan al usuario.
27. **Assets comercialmente utilizables:** los dibujos y sonidos son originales, y las fuentes son OFL. Falta buscar marcas registradas para los nombres.

## Estado

28. **Pendiente:** ver [TASKS](TASKS.md).
29. **Bloqueado:** medir fotos y comparar modelos (clave de API y gasto); probar en teléfonos físicos.
30. **Ramas:** se creó `feature/macromate-cozy-adventure`.
31. **Commits:** `git log --oneline 177cd88..main`. Son unidades reales de trabajo, sin commits de relleno.
32. **Ejecutarlo:** ver [README](README.md).
33. **Reproducir los benchmarks:** ver [benchmarks/README](benchmarks/README.md).
34. **Desplegarlo:** un push a `main` publica en Vercel y Render.
35. **Antes de venderlo:** medir las fotos, buscar marcas, privacidad y términos, copias de seguridad y alertas, y una revisión de nutrición y de accesibilidad con personas.

## Preparación comercial: 69 / 100

Autoevaluación, no certificación. Método y pesos en [PRODUCTION_READINESS](reports/PRODUCTION_READINESS.md). Sirve para una beta pública gratuita; todavía no para cobrar.

| Área | Estado |
| --- | --- |
| Registro, diario, recetas, informes, exportación | Implementado y probado |
| Etiquetas incompletas y búsqueda de nutrientes | Implementado y probado |
| Campamento, amistad, límites de recompensa, reinicio | Implementado y probado |
| Visitas, cocina, tienda, evolución, misiones | Implementado; probado en el servidor y una vez en navegador |
| Decoración, viajes, Cocina de campamento | Implementado; probado en parte |
| Foto con IA | Implementado; probado con respuestas simuladas |
| Lector de código con cámara | Ya existía; no probado en teléfono |
| Comida colombiana en la tabla de referencia | Parcial |
| Páginas de acceso con el estilo nuevo | Parcial |
| Recordatorios | No implementado |
| Precisión con fotos y comparación de modelos | Bloqueado: clave de API |
| Gasto en IA, auditoría externa, asesoría legal | Pendiente de autorización |
