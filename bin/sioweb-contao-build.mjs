#!/usr/bin/env node
import { rmSync } from 'node:fs';
import { build } from 'vite';
import { discoverTargets } from '../lib/discovery.mjs';
import { splitEntries, createScriptConfig } from '../lib/vite-config.mjs';
import { buildStyles } from '../lib/sass-builder.mjs';
import { ensurePublicMarker } from '../lib/public-marker.mjs';

const projectRoot = process.cwd();

async function main() {
    const watch = process.argv.includes('--watch');
    const sourcemap = !process.argv.includes('--no-sourcemap');
    const noPublic = !process.argv.includes('--no-public');
    const mode = process.env.NODE_ENV || 'production';
    const targets = discoverTargets(projectRoot);

    if (targets.length === 0) {
        console.warn('Keine Ziele mit .webpack oder .vite gefunden.');
        return;
    }

    const scriptConfigs = [];

    for (const target of targets) {
        rmSync(target.outDir, { recursive: true, force: true });
        if (!noPublic) {
            ensurePublicMarker(target.outDir);
        }

        const { scripts, styles } = splitEntries(target.entries);
        const options = { root: projectRoot, watch, mode, sourcemap };

        buildStyles(target, styles, options);

        if (scripts.length > 0) {
            scriptConfigs.push(createScriptConfig(target, options, scripts));
        }
    }

    if (scriptConfigs.length > 0) {
        await Promise.all(scriptConfigs.map((config) => build(config)));
    } else if (watch) {
        setInterval(() => {}, 1 << 30);
    }
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
