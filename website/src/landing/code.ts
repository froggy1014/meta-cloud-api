export interface Sample {
    code: string;
    /** Step name of each line, so the demo can point at the code that is running. */
    steps: string[];
}

/** Reads a type-checked sample: shows what is between `//# start` and `//# end`, and turns `//# name` into step names. */
export function parseSample(raw: string): Sample {
    const lines: string[] = [];
    const steps: string[] = [];
    let step = '';
    let shown = false;
    for (const line of raw.split('\n')) {
        const marker = line.match(/^\s*\/\/# (\w+)/)?.[1];
        if (marker === 'start') shown = true;
        else if (marker === 'end') break;
        else if (marker) step = marker === 'none' ? '' : marker;
        else if (shown) {
            lines.push(line);
            steps.push(line.trim() ? step : '');
        }
    }
    return { code: lines.join('\n').trim(), steps };
}
