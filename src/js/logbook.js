import { initI18n } from './lang/lang.js';
import { initLogbookPage } from './pages/logbook.js';
function bootstrap(){initI18n();initLogbookPage();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootstrap);else bootstrap();
