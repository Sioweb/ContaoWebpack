import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';


export function ensurePublicMarker(outDir, fileName = '.public') {
    const markerFile = path.join(outDir, fileName);


    if (existsSync(markerFile)) {
        return false;
    }


    mkdirSync(outDir, { recursive: true });
    writeFileSync(markerFile, '', { mode: 0o644 });


    return true;
}
