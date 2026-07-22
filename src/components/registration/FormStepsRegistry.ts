import { 
  Step1_Identificacion, Step2_Enfermedad 
} from './FormSteps';
import { Step3_Fenotipo } from './FormSteps2';
import { Step4_Historia, Step5_Indicacion, Step6_Esquema } from './FormSteps3';
import { Step7_Laboratorio, Step8_Indices, Step9_Endoscopia } from './FormSteps4';
import { Step10_Desenlaces, Step11_Seguridad } from './FormSteps5';

export const formSectionsDef = [
  { title: "Identificación y datos sociodemográficos", component: Step1_Identificacion },
  { title: "Características de la EII", component: Step2_Enfermedad },
  { title: "Fenotipo (Clasificación automática)", component: Step3_Fenotipo },
  { title: "Historia terapéutica previa", component: Step4_Historia },
  { title: "Indicación de terapia combinada", component: Step5_Indicacion },
  { title: "Esquema de terapia combinada", component: Step6_Esquema },
  { title: "Actividad inflamatoria basal", component: Step7_Laboratorio },
  { title: "Índices clínicos basales", component: Step8_Indices },
  { title: "Endoscopia basal", component: Step9_Endoscopia },
  { title: "Desenlaces", component: Step10_Desenlaces },
  { title: "Seguridad y eventos adversos", component: Step11_Seguridad },
];
