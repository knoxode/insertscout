export function parseCigar(cigar: string) {
  const ops = cigar.match(/(\d+)([MIDNSHP=X])/g) || [];
  let readConsumed = 0;
  let leftClip = 0;
  let rightClip = 0;

  ops.forEach((op, i) => {
    const match = op.match(/(\d+)([MIDNSHP=X])/);
    if (!match) return;

    const len = Number(match[1]);
    const code = match[2];

    if (i === 0 && code === "S") leftClip = len;
    if (i === ops.length - 1 && code === "S") rightClip = len;

    if (["M", "I", "S", "=", "X"].includes(code)) {
      readConsumed += len;
    }
  });

  return {
    readStart: leftClip,
    readEnd: readConsumed - rightClip,
    readLength: readConsumed,
    leftClip,
    rightClip
  };
}

