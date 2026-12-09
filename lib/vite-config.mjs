import { contaoEntryPlugin, VIRTUAL_ENTRY } from './plugins/contao-entry.mjs';
import { brotliPlugin } from './plugins/brotli.mjs';

export const ENTRY_NAME = 'main';

const SCRIPT_PATTERN = /\.js$/;
const STYLE_PATTERN = /\.(s?css)$/;

export function assetFileNames(info) {
    const name = info.names?.[0] ?? info.name ?? '';

    if (/\.(png|jpe?g|gif|svg|webp)$/i.test(name)) {
        return 'src/img/[hash][extname]';
    }
    if (/\.(eot|ttf|woff2?)$/i.test(name)) {
        return 'src/fonts/[hash][extname]';
    }
    return 'assets/[name]-[hash][extname]';
}

export function splitEntries(entries) {
    return {
        scripts: entries.filter((file) => SCRIPT_PATTERN.test(file)),
        styles: entries.filter((file) => STYLE_PATTERN.test(file)),
    };
}

export function createScriptConfig(target, { root, watch, mode, sourcemap }, scripts) {
    return {
        configFile: false,
        root,
        publicDir: false,
        base: './',
        mode,
        plugins: [contaoEntryPlugin(scripts, { withGlobal: true }), brotliPlugin()],
        build: {
            outDir: target.outDir,
            emptyOutDir: false,
            sourcemap,
            minify: mode === 'production' ? 'esbuild' : false,
            target: 'es2022',
            assetsInlineLimit: 0,
            reportCompressedSize: false,
            ...(watch
                ? {
                      watch: {
                          aggregateTimeout: 300,
                          chokidar: { usePolling: true, interval: 1000 },
                      },
                  }
                : {}),
            rollupOptions: {
                input: { [ENTRY_NAME]: VIRTUAL_ENTRY },
                output: {
                    format: 'iife',
                    inlineDynamicImports: true,
                    entryFileNames: 'src/js/[name].js',
                    chunkFileNames: 'src/js/[name].js',
                    assetFileNames,
                },
            },
        },
    };
}
