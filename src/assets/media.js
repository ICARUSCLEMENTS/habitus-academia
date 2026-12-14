import bench from "./exercicios/bench.jpg";
import curl from "./exercicios/curl.jpg";
import deadlift from "./exercicios/deadlift.jpg";
import hipthrust from "./exercicios/hipthrust.jpg";
import legpress from "./exercicios/legpress.jpg";
import plank from "./exercicios/plank.jpg";
import pulldown from "./exercicios/pulldown.jpg";
import shoulder from "./exercicios/shoulder.jpg";
import squat from "./exercicios/squat.jpg";
import treadmill from "./exercicios/treadmill.jpg";
import triceps from "./exercicios/triceps.jpg";
import gymBackground from "./gym-login-bg.jpg";

const LOCAL = { bench, curl, deadlift, hipthrust, legpress, plank, pulldown, shoulder, squat, treadmill, triceps };

export { gymBackground };

/**
 * Resolve a imagem vinda da API: "asset:squat" (imagens do protótipo empacotadas no app),
 * URL absoluta ou data URL (fotos enviadas pelo professor).
 */
export function resolveImage(value) {
  if (!value) return squat;
  if (value.startsWith("asset:")) return LOCAL[value.slice(6)] ?? squat;
  return value;
}
