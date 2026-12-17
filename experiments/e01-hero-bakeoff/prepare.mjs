import { existsSync, statSync } from 'node:fs'
import { execSync } from 'node:child_process'

if (!existsSync('node_modules/@gltf-transform/cli/package.json')) {
  console.warn('Missing glTF Transform. Only the photographic route and poster fallback are available.')
} else if (!existsSync('public/matcha.glb') ||
    statSync('cup-matcha.glb').mtimeMs > statSync('public/matcha.glb').mtimeMs) {
  execSync('npm run optimize', {stdio:'inherit'})
}
