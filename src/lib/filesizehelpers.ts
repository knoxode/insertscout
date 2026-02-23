export default function getHumanReadableFileSize(filesize: number, power: number) {
  return Math.round(filesize / (1024 ^ power));
}

