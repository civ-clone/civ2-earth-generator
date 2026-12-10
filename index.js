"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerRules = exports.tribes = exports.startTilesOn = exports.startTileOn = exports.locateOnMap = exports.locateOnEarthMap = exports.toDoubled = exports.terrainLetters = exports.squares = exports.playedSquares = exports.fromDoubled = exports.getEarthMap = exports.findEarthMap = exports.earthMaps = exports.terrainTypes = exports.earthGeneratorId = exports.Earth = void 0;
var Earth_1 = require("./Earth");
Object.defineProperty(exports, "Earth", { enumerable: true, get: function () { return Earth_1.Earth; } });
Object.defineProperty(exports, "earthGeneratorId", { enumerable: true, get: function () { return Earth_1.earthGeneratorId; } });
Object.defineProperty(exports, "terrainTypes", { enumerable: true, get: function () { return Earth_1.terrainTypes; } });
var EarthMaps_1 = require("./EarthMaps");
Object.defineProperty(exports, "earthMaps", { enumerable: true, get: function () { return EarthMaps_1.earthMaps; } });
Object.defineProperty(exports, "findEarthMap", { enumerable: true, get: function () { return EarthMaps_1.findEarthMap; } });
Object.defineProperty(exports, "getEarthMap", { enumerable: true, get: function () { return EarthMaps_1.getEarthMap; } });
var EarthMap_1 = require("./EarthMap");
Object.defineProperty(exports, "fromDoubled", { enumerable: true, get: function () { return EarthMap_1.fromDoubled; } });
Object.defineProperty(exports, "playedSquares", { enumerable: true, get: function () { return EarthMap_1.playedSquares; } });
Object.defineProperty(exports, "squares", { enumerable: true, get: function () { return EarthMap_1.squares; } });
Object.defineProperty(exports, "terrainLetters", { enumerable: true, get: function () { return EarthMap_1.terrainLetters; } });
Object.defineProperty(exports, "toDoubled", { enumerable: true, get: function () { return EarthMap_1.toDoubled; } });
var earthLocation_1 = require("./lib/earthLocation");
Object.defineProperty(exports, "locateOnEarthMap", { enumerable: true, get: function () { return earthLocation_1.locateOnEarthMap; } });
Object.defineProperty(exports, "locateOnMap", { enumerable: true, get: function () { return earthLocation_1.locateOnMap; } });
var startTiles_1 = require("./startTiles");
Object.defineProperty(exports, "startTileOn", { enumerable: true, get: function () { return startTiles_1.startTileOn; } });
Object.defineProperty(exports, "startTilesOn", { enumerable: true, get: function () { return startTiles_1.startTilesOn; } });
var tribes_1 = require("./tribes");
Object.defineProperty(exports, "tribes", { enumerable: true, get: function () { return tribes_1.tribes; } });
const registerRules_1 = require("./registerRules");
exports.registerRules = registerRules_1.default;
// The plugin loader imports this for its side effects: until it passes a game of its own, the rules go into the module
//  registry, which is the default game's.
(0, registerRules_1.default)();
//# sourceMappingURL=index.js.map