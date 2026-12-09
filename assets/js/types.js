"use strict";
/* Aula Control — modelo de dominio y contratos compartidos.
 *
 * Solo tipos e interfaces (se borran al compilar) más las constantes de
 * identidad. Los tipos de UI (FieldOpt, ModalOptions, BarItem…) viven aquí para
 * que ui.ts, charts.ts y las vistas compartan contrato sin imports.
 */
var AC;
(function (AC) {
    AC.APP_NAME = 'Aula Control';
    AC.APP_VERSION = '1.12.1'; // Debe coincidir con package.json (lo valida npm run arch).
})(AC || (AC = {}));
