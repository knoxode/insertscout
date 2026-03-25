export function parseCigar(cigar) {
    const ops = cigar.match(/(\d+)([MIDNSHP=X])/g);
    if (!ops) {
        throw new Error(`Invalid CIGAR string: ${cigar}`);
    }
    let readConsumed = 0;
    let leftClip = 0;
    let rightClip = 0;
    ops.forEach((op, i) => {
        const match = op.match(/^(\d+)([MIDNSHP=X])$/);
        if (!match) {
            throw new Error(`Invalid CIGAR op: ${op} in ${cigar}`);
        }
        const len = Number(match[1]);
        const code = match[2];
        if (i === 0 && code === "S")
            leftClip = len;
        if (i === ops.length - 1 && code === "S")
            rightClip = len;
        if (code === "M" || code === "I" || code === "S" || code === "=" || code === "X") {
            readConsumed += len;
        }
    });
    return {
        readStart: leftClip,
        readEnd: readConsumed - rightClip,
        readLength: readConsumed,
        leftClip,
        rightClip,
    };
}
