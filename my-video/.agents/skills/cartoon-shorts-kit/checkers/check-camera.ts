import { checkCamera } from "../../src/style/camera";
import { LAB_CAMERA } from "../../src/labCamera";
const fails = checkCamera(LAB_CAMERA);
console.log(fails.length ? `FAIL\n${fails.slice(0, 10).join("\n")}` : "PASS camera");
process.exit(fails.length ? 1 : 0);
