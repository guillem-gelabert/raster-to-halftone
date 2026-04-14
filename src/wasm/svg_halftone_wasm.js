/* @ts-self-types="./svg_halftone_wasm.d.ts" */
import * as wasm from "./svg_halftone_wasm_bg.wasm";
import { __wbg_set_wasm } from "./svg_halftone_wasm_bg.js";

__wbg_set_wasm(wasm);
wasm.__wbindgen_start();
export {
    init_panic_hook, process_image
} from "./svg_halftone_wasm_bg.js";
