const path = require('node:path')
const { configureExpo, loadSiteBuild } = require('./scripts/site-build-config.cjs')

module.exports = ({ config }) => configureExpo(config, loadSiteBuild(path.join(__dirname, 'site-build.json')))
