import * as sass from 'sass';
import { mkdirSync, writeFileSync, readFileSync, existsSync, watch } from 'node:fs';
import { createHash } from 'node:crypto';
import { brotliCompressSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IMG_PATTERN = /\.(png|jpe?g|gif|svg|webp)$/i;
const FONT_PATTERN = /\.(eot|ttf|woff2?)$/i;

function resolveAssetFile(cleanUrl, target, root) {
    const normalized = cleanUrl.replace(/^~/, '');
    const candidates = [
        path.resolve(target.root, normalized),
        path.resolve(target.root, 'scss', normalized),
        path.resolve(root, 'node_modules', normalized),
        path.resolve(target.root, 'node_modules', normalized),
    ];

    return candidates.find(existsSync);
}

function rewriteAndCopyAssets(css, target, root) {
    return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (match, quote, rawUrl) => {
        if (/^(data:|https?:|\/\/|#)/i.test(rawUrl)) {
            return match;
        }

        const [cleanUrl, suffix = ''] = rawUrl.split(/(?=[?#])/);
        const sourceFile = resolveAssetFile(cleanUrl, target, root);

        if (!sourceFile) {
            return match;
        }

        const ext = path.extname(sourceFile);
        let subDir = null;

        if (IMG_PATTERN.test(ext)) {
            subDir = 'img';
        } else if (FONT_PATTERN.test(ext)) {
            subDir = 'fonts';
        } else {
            return match;
        }

        const content = readFileSync(sourceFile);
        const hash = createHash('sha256').update(content).digest('hex').slice(0, 8);
        const hashedName = `${hash}${ext}`;

        const destDir = path.join(target.outDir, 'src', subDir);
        mkdirSync(destDir, { recursive: true });
        writeFileSync(path.join(destDir, hashedName), content);

        return `url(${quote}../${subDir}/${hashedName}${suffix}${quote})`;
    });
}

export function buildStyles(target, styles, { root, mode, sourcemap, watch: isWatch }) {
    if (styles.length === 0) {
        return;
    }

    const outDir = path.join(target.outDir, 'src/css');
    const cssFile = path.join(outDir, 'styles.min.css');
    const mapFile = path.join(outDir, 'styles.min.css.map');

    const loadPaths = [
        path.join(target.root, 'scss'),
        target.root,
        path.join(root, 'node_modules'),
        root,
    ].filter(existsSync);

    const entrySource = styles
        .map((file) => `@import "${file.replace(/\\/g, '/')}";`)
        .join('\n');

    const writeWithBrotli = (filePath, content) => {
        writeFileSync(filePath, content);
        writeFileSync(`${filePath}.br`, brotliCompressSync(Buffer.from(content)));
    };

    const compile = () => {
        try {
            const result = sass.compileString(entrySource, {
                loadPaths,
                style: mode === 'production' ? 'compressed' : 'expanded',
                sourceMap: sourcemap,
                sourceMapIncludeSources: true,
            });

            mkdirSync(outDir, { recursive: true });

            let css = rewriteAndCopyAssets(result.css, target, root);

            if (sourcemap && result.sourceMap) {
                result.sourceMap.sources = result.sourceMap.sources.map((src) => {
                    if (src.startsWith('file://')) {
                        return path.relative(outDir, fileURLToPath(src)).replace(/\\/g, '/');
                    }
                    return src;
                });

                css += '\n/*# sourceMappingURL=styles.min.css.map */';
                writeWithBrotli(mapFile, JSON.stringify(result.sourceMap));
            }

            writeWithBrotli(cssFile, css);
        } catch (err) {
            console.error(`[Sass Error] ${target.root}:`, err.message);
        }
    };

    compile();

    if (isWatch) {
        const watchDirs = new Set(
            [
                path.join(target.root, 'scss'),
                ...styles.map((file) => path.dirname(file)),
            ].filter(existsSync)
        );

        let timer;
        for (const dir of watchDirs) {
            watch(dir, { recursive: true }, (_event, filename) => {
                if (!filename || !/\.(s?css)$/i.test(filename)) {
                    return;
                }
                clearTimeout(timer);
                timer = setTimeout(compile, 100);
            });
        }
    }
}
