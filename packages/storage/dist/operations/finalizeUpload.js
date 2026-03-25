export async function finalizeUpload(backend, destTemp, destFinal) {
    if (backend.rename) {
        await backend.rename(destTemp, destFinal);
        return;
    }
    if (backend.copy && backend.delete) {
        await backend.copy(destTemp, destFinal);
        await backend.delete(destTemp);
        return;
    }
    throw new Error("Backend must implement rename() or copy()+delete()");
}
