export default function getHumanReadableFileSize(filesize, power) {
    return Number((filesize / (1024 ** power)).toFixed(2));
}
