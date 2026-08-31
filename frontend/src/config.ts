/** Valores de configuración del frontend. */

/** Nombre del negocio que se muestra en la cabecera.
 *
 * Provisional. El sistema todavía no tiene tabla de negocios, por lo que no
 * hay de dónde leerlo: cada usuario deberá pertenecer a un negocio y el nombre
 * vendrá de ahí. Se mantiene aquí, en un único lugar y señalado, en lugar de
 * repetirlo dentro de un componente, para que sustituirlo por el dato real sea
 * un cambio de una línea.
 */
export const NOMBRE_NEGOCIO = 'Bolivian Culinary Center'

/** Etiquetas legibles de los roles, para no mostrar el valor crudo. */
export const ETIQUETAS_ROL = {
  admin: 'Administrador',
  propietario: 'Propietario',
  empleado: 'Empleado',
} as const
