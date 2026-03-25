export default function getHumanReadableFileSize(
  filesize: number,
  power: number
) {
  return Number(
    (filesize / (1024 ** power)).toFixed(2)
  );
}
