// Run before every push: node tests/stamp.js   Marks this version, so phones know to fetch it.
const fs = require("fs"), path = require("path"), R = path.join(__dirname, ".."), sw = path.join(R, "sw.js"), text = fs.readFileSync(sw, "utf8");
const files = JSON.parse(text.match(/FILES = (\[[^\]]*\])/)[1]), h = require("crypto").createHash("sha256"); files.forEach(f => h.update(f).update(fs.readFileSync(path.join(R, f))));
const stamp = h.digest("hex").slice(0, 10), now = text.match(/STAMP = "([^"]*)"/)[1];
if (require.main === module) { fs.writeFileSync(sw, text.replace(/STAMP = "[^"]*"/, `STAMP = "${stamp}"`)); console.log("version", stamp); }
module.exports = { stamp, now, files };
