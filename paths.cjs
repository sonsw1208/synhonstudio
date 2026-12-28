"use strict";
// Các thư mục nặng (models, Advanced, node_modules, looks) có thể nằm ngay cạnh server.cjs
// hoặc dùng chung với "Lumi Studio 3" ở cùng thư mục cha.
const fs = require("node:fs"), path = require("node:path");
const roots = [__dirname, path.join(__dirname, "..", "Lumi Studio 3")];
exports.heavy = (rel) => roots.map((r) => path.join(r, rel)).find((f) => fs.existsSync(f)) || path.join(__dirname, rel);
