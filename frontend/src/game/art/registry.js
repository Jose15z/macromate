import Botanic from "./creatures/botanic";
import Chiguilo from "./creatures/chiguilo";
import Dusk from "./creatures/dusk";
import Ember from "./creatures/ember";
import Melody from "./creatures/melody";
import Moonlit from "./creatures/moonlit";
import Roamer from "./creatures/roamer";
import Shift from "./creatures/shift";
import Spark from "./creatures/spark";
import Tide from "./creatures/tide";
import { Fraylo, Kunturi } from "./creatures/ancestral";

/* The original creature pack. One entry per form: which drawing, its
   palette, its rarer aurora palette, relative size on the hill, and where
   accessories sit (head top, eyes, neck) in drawing units. `top` is given
   when ears or flames reach well above the head.
   Adding a form = one entry here plus one JSON file in the backend. */

const botanic = { Art: Botanic, anchor: { head: [80, 30, 0.95], eyes: [80, 77, 26], neck: [80, 94, 0.8] } };
const ember = { Art: Ember, top: -8, anchor: { head: [80, 30, 1], eyes: [80, 60, 32], neck: [80, 88, 0.95] } };
const tide = { Art: Tide, anchor: { head: [80, 22, 1.1], eyes: [80, 47, 34], neck: [80, 82, 1] } };
const spark = { Art: Spark, top: -6, anchor: { head: [80, 34, 0.9], eyes: [80, 60, 36], neck: [80, 86, 0.8] } };
const shift = { Art: Shift, anchor: { head: [80, 24, 1.1], eyes: [80, 54, 50], neck: [80, 82, 0.95] } };
const melody = { Art: Melody, anchor: { head: [80, 22, 0.85], eyes: [80, 45, 26], neck: [80, 68, 1] } };

export const ORIGINAL_PACK = {
  chiguilo: {
    Art: Chiguilo, size: 1.75, anchor: { head: [78, 18, 1.15], eyes: [78, 46, 46], neck: [78, 82, 1.25] },
    palette: { body: "#c99a6b", belly: "#eed3ac", shade: "#a87a50", cheek: "#ee9f8c", accent: "#5b4038" },
    aurora: { body: "#a9b8d8", belly: "#e9ecf8", shade: "#8393bd", cheek: "#f0a8c0", accent: "#4a4a6a" },
  },
  mosslet: {
    ...botanic, stage: 1, size: 0.82,
    palette: { leaf: "#8cbf6a", leafDark: "#5f9550", body: "#f3dfbb", belly: "#fff3da", shade: "#d9b98a", cheek: "#f3a08f", accent: "#6a4a3c", sprout: "#b9dd7f" },
    aurora: { leaf: "#e7a6c4", leafDark: "#c0779f", body: "#fbeae0", belly: "#fffaf3", shade: "#e2c3bb", cheek: "#f39aa6", accent: "#6d4460", sprout: "#f7cfe0" },
  },
  bramblo: {
    ...botanic, stage: 2, size: 1,
    palette: { leaf: "#74ad5f", leafDark: "#4c8248", body: "#f0d6ab", belly: "#fff0d2", shade: "#cda876", cheek: "#f0988a", accent: "#5e4035", berry: "#d9546b" },
    aurora: { leaf: "#d491b8", leafDark: "#a8668f", body: "#f9e3d8", belly: "#fff7ee", shade: "#d9b5ae", cheek: "#ee90a0", accent: "#633c56", berry: "#6c8fd6" },
  },
  grovemoss: {
    ...botanic, stage: 3, size: 1.22, anchor: { ...botanic.anchor, head: [80, 26, 1] },
    palette: { leaf: "#5f9c5a", leafDark: "#3c7145", body: "#ecd0a2", belly: "#fdecca", shade: "#c39c69", cheek: "#ed9283", accent: "#54382f", berry: "#e8894f", flower: "#fbd3dc" },
    aurora: { leaf: "#b981b8", leafDark: "#855690", body: "#f5dcd6", belly: "#fff3ec", shade: "#cfa8a8", cheek: "#ea8a9d", accent: "#57344f", berry: "#7ec3c9", flower: "#fff1b8" },
  },
  toastle: {
    ...ember, stage: 1, size: 0.84,
    palette: { shell: "#dc9550", shellDark: "#b4703a", crumb: "#f6c88b", body: "#f8dcb4", belly: "#fff2da", shade: "#dcae78", cheek: "#f38f79", accent: "#6b3f34" },
    aurora: { shell: "#8b7fd0", shellDark: "#6557a8", crumb: "#c9c0f2", body: "#efe6fa", belly: "#fbf8ff", shade: "#c4b5e2", cheek: "#ee97b5", accent: "#463a6b" },
  },
  cindertuft: {
    ...ember, stage: 2, size: 1.02,
    palette: { shell: "#cf7a45", shellDark: "#9f5632", crumb: "#f2b47a", body: "#f6d3a6", belly: "#ffeccf", shade: "#d19d67", cheek: "#ef826d", accent: "#5f362d" },
    aurora: { shell: "#7568c0", shellDark: "#524595", crumb: "#b8adee", body: "#e8ddf7", belly: "#f8f3ff", shade: "#b5a3da", cheek: "#ea8aac", accent: "#3d3160" },
  },
  hearthorn: {
    ...ember, stage: 3, size: 1.24,
    palette: { shell: "#b8623c", shellDark: "#85422a", crumb: "#eea56c", body: "#f2c998", belly: "#ffe6c3", shade: "#c58d59", cheek: "#ea7661", accent: "#532d26", scarf: "#f2b04f" },
    aurora: { shell: "#5f54ab", shellDark: "#3f357c", crumb: "#a89ae6", body: "#dfd2f3", belly: "#f4edff", shade: "#a591d0", cheek: "#e57da2", accent: "#332852", scarf: "#8fd6d0" },
  },
  plipkin: {
    ...tide, stage: 1, size: 0.82,
    palette: { body: "#8fbfd6", belly: "#f2f8f4", shade: "#6a9dba", cheek: "#f4a7a6", accent: "#3f4c66", fin: "#5fc0cf", finDark: "#3f9bb0", pebble: "#d9c9b0" },
    aurora: { body: "#f0bf9d", belly: "#fff6ea", shade: "#d49a78", cheek: "#ee8f8c", accent: "#6a4038", fin: "#f7d774", finDark: "#d5ac42", pebble: "#b9cbe6" },
  },
  rippletot: {
    ...tide, stage: 2, size: 1.02,
    palette: { body: "#74abc9", belly: "#eef6f2", shade: "#5288a9", cheek: "#f29c9c", accent: "#374460", fin: "#56bcc9", finDark: "#368fa3", pebble: "#e2d2b8" },
    aurora: { body: "#eab089", belly: "#fff2e2", shade: "#c78963", cheek: "#ea8583", accent: "#5f3831", fin: "#f4cf62", finDark: "#c99d33", pebble: "#a9bfe0" },
  },
  lagooma: {
    ...tide, stage: 3, size: 1.24,
    palette: { body: "#5b93b8", belly: "#e9f3f0", shade: "#406f94", cheek: "#ee9091", accent: "#2f3a55", fin: "#6fd0d6", finDark: "#3a95a5", pebble: "#ecdcc0" },
    aurora: { body: "#e09f78", belly: "#ffeeda", shade: "#b77652", cheek: "#e67a79", accent: "#54302a", fin: "#ffe08a", finDark: "#c39a34", pebble: "#9ab3da" },
  },
  zizzbit: {
    ...spark, stage: 1, size: 0.84,
    palette: { body: "#f1dca0", belly: "#fff7dc", shade: "#d6b86c", cheek: "#f2998c", accent: "#6a5436", inner: "#f7bfa8", glow: "#ffd84f" },
    aurora: { body: "#b9dccb", belly: "#f3fbf5", shade: "#8bbba6", cheek: "#f0a0a8", accent: "#3f5a52", inner: "#e2c5ec", glow: "#ff9fc6" },
  },
  voltuft: {
    ...spark, stage: 2, size: 1.05,
    palette: { body: "#ecd088", belly: "#fff3cd", shade: "#c9a553", cheek: "#ee8d80", accent: "#5b462b", inner: "#f3b096", glow: "#ffcf33", mane: "#8a6fb0" },
    aurora: { body: "#a4d2bd", belly: "#edf9f1", shade: "#74ab93", cheek: "#ea949d", accent: "#345048", inner: "#d8b4e6", glow: "#ff8dba", mane: "#4f6fa8" },
  },
  morfli: {
    ...shift, route: "neutral", size: 0.88,
    palette: { body: "#f0d3dc", belly: "#fdf0f0", shade: "#dcb3c2", gill: "#e58fa8", gillDark: "#c46e8a", cheek: "#ee92a0", accent: "#6d4458" },
    aurora: { body: "#cfe6dd", belly: "#f3fbf7", shade: "#a6cdbf", gill: "#6fbfae", gillDark: "#4c9a8a", cheek: "#f2a4a4", accent: "#3f5e56" },
  },
  solmorf: {
    ...shift, route: "sun", size: 1.05, anchor: { ...shift.anchor, head: [80, 16, 1] },
    palette: { body: "#fbe3b3", belly: "#fff8e4", shade: "#e4bf7e", gill: "#f5a95b", gillDark: "#d3813a", glow: "#ffd25e", cheek: "#f29483", accent: "#74502f" },
    aurora: { body: "#fbd4cf", belly: "#fff3ef", shade: "#e2a7a4", gill: "#ea7391", gillDark: "#bf4f70", glow: "#ffb8c6", cheek: "#ef8390", accent: "#73384a" },
  },
  lunamorf: {
    ...shift, route: "moon", size: 1.05, anchor: { ...shift.anchor, head: [80, 14, 1] },
    palette: { body: "#9aa0cf", belly: "#dfe1f6", shade: "#777db1", gill: "#5f6cb0", gillDark: "#434f8d", glow: "#f8ecae", cheek: "#e6a0c0", accent: "#363a66" },
    aurora: { body: "#8cc0c4", belly: "#dcf2f0", shade: "#649ba1", gill: "#3f8f98", gillDark: "#2b6c75", glow: "#ffd9ee", cheek: "#eda6b4", accent: "#274b52" },
  },
  humbelle: {
    ...melody, stage: 1, size: 0.84,
    palette: { body: "#f4b9a6", belly: "#fff0e2", wing: "#e2917f", accent: "#c56d62", gold: "#f0cb68", beak: "#e59a43", cheek: "#ef7f78" },
    aurora: { body: "#a9cdea", belly: "#f0f8ff", wing: "#7badd6", accent: "#5684b4", gold: "#f3b8d2", beak: "#e8a35c", cheek: "#f09db0" },
  },
  carillune: {
    ...melody, stage: 2, size: 1.05, anchor: { ...melody.anchor, head: [80, 14, 0.9] },
    palette: { body: "#e79a92", belly: "#ffeadd", wing: "#c86f72", accent: "#94506b", gold: "#f3c654", beak: "#dc8c3a", cheek: "#e86e6e" },
    aurora: { body: "#8bb8e0", belly: "#e8f3ff", wing: "#5b91c6", accent: "#3f6aa3", gold: "#f6a9cb", beak: "#e2954c", cheek: "#ec8fa6" },
  },
  murmoth: {
    Art: Dusk, size: 0.95, anchor: { head: [80, 28, 0.9], eyes: [80, 56, 30], neck: [80, 86, 0.9] },
    palette: { body: "#8f7fb5", belly: "#efe6f6", shade: "#6d5e94", wing: "#a896cc", wingDark: "#6a5a94", glow: "#f7dc93", cheek: "#ee9dbb", accent: "#3f3459" },
    aurora: { body: "#7fb09a", belly: "#eaf6ea", shade: "#5c8d78", wing: "#a3cfb3", wingDark: "#4f8069", glow: "#ffc0cf", cheek: "#f3a69c", accent: "#2f4a40" },
  },
  fraylo: {
    Art: Fraylo, size: 1.02, anchor: { head: [80, 30, 1], eyes: [80, 57, 34], neck: [80, 84, 0.95] },
    palette: { body: "#f4e6c6", leaf: "#c6d6b4", leafDark: "#93ad8a", trunk: "#a98a63", trunkDark: "#7f6443", flower: "#f8cf4d", accent: "#b87a26", cheek: "#eea08c" },
    aurora: { body: "#f1e4ef", leaf: "#cfc3e6", leafDark: "#9d8cc2", trunk: "#8a86a8", trunkDark: "#65617f", flower: "#ff9fb2", accent: "#a94f6b", cheek: "#ee9ab2" },
  },
  kunturi: {
    Art: Kunturi, size: 1.12, anchor: { head: [80, 16, 0.95], eyes: [80, 44, 28], neck: [80, 78, 1.1] },
    palette: { body: "#4c5268", belly: "#6d7490", head: "#e6b3a0", crest: "#cf6b5b", wing: "#697090", wingDark: "#3a3f54", collar: "#e9e4d8", beak: "#f0b64e", gold: "#f3c654", accent: "#b98524", cheek: "#ec8a80" },
    aurora: { body: "#7c5f86", belly: "#a585ad", head: "#f0c9b8", crest: "#4fa3a0", wing: "#a07cab", wingDark: "#5c4566", collar: "#efe0ec", beak: "#f2b661", gold: "#8fdcd3", accent: "#3e8f89", cheek: "#f0979f" },
  },
  tropillo: {
    Art: Roamer, top: -2, size: 0.96, anchor: { head: [82, 16, 1], eyes: [82, 54, 36], neck: [82, 86, 1] },
    palette: { body: "#eec3a0", belly: "#fdeedd", shell: "#c98d6c", shellDark: "#9a6448", crumb: "#e8b795", shade: "#d9a07c", inner: "#f6b9a8", cheek: "#ef8f7d", accent: "#5d3a30", leaf: "#8fbf62", leafDark: "#5f9048", map: "#fff3cf" },
    aurora: { body: "#c4dbe6", belly: "#f4fafc", shell: "#7ea3bd", shellDark: "#547a95", crumb: "#b5d0df", shade: "#9dbdce", inner: "#f0c2d2", cheek: "#ee9db0", accent: "#34495c", leaf: "#f2b965", leafDark: "#c78934", map: "#fdeef3" },
  },
  zarigo: {
    Art: Moonlit, top: 4, size: 0.92, anchor: { head: [80, 20, 1], eyes: [80, 52, 32], neck: [80, 82, 1] },
    palette: { body: "#5f6b85", belly: "#c9cfdd", mask: "#fbf6ec", ear: "#4a546c", inner: "#eeb0ac", paw: "#e6b3a8", tail: "#e6b3a8", tailDark: "#c78a80", cape: "#6fa06a", capeDark: "#48774c", glow: "#f8df8e", berry: "#5b6fc4", cheek: "#f0a09a", accent: "#c96b72" },
    aurora: { body: "#a8745c", belly: "#ecd3bf", mask: "#fff8ea", ear: "#875a46", inner: "#f3c3a8", paw: "#f0c4b0", tail: "#f0c4b0", tailDark: "#cf977e", cape: "#7b78b8", capeDark: "#565392", glow: "#ffd98a", berry: "#d9546b", cheek: "#f09c88", accent: "#8f3f4c" },
  },
};
